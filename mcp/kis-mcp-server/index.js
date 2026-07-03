/**
 * 한국투자증권 KIS OpenAPI MCP 서버
 * Cursor IDE에서 Claude AI가 직접 주식 데이터를 조회하고 매매할 수 있도록 지원
 *
 * 사용 방법:
 * 1. npm install
 * 2. .cursor/mcp.json 에 설정 추가
 * 3. Cursor 재시작
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import axios from 'axios'

const APP_KEY = process.env.KIS_APP_KEY || ''
const APP_SECRET = process.env.KIS_APP_SECRET || ''
const INVESTMENT_TYPE = process.env.KIS_INVESTMENT_TYPE || 'F'

const BASE_URL = INVESTMENT_TYPE === 'T'
  ? 'https://openapi.koreainvestment.com:9443'
  : 'https://openapivts.koreainvestment.com:29443'

let cachedToken = null
let tokenExpiry = null

async function getAccessToken() {
  if (cachedToken && tokenExpiry && new Date() < tokenExpiry) {
    return cachedToken
  }

  const response = await axios.post(`${BASE_URL}/oauth2/tokenP`, {
    grant_type: 'client_credentials',
    appkey: APP_KEY,
    appsecret: APP_SECRET,
  })

  cachedToken = response.data.access_token
  tokenExpiry = new Date(Date.now() + 12 * 60 * 60 * 1000)
  return cachedToken
}

function kisHeaders(token, trId) {
  return {
    authorization: `Bearer ${token}`,
    appkey: APP_KEY,
    appsecret: APP_SECRET,
    tr_id: trId,
    'Content-Type': 'application/json',
  }
}

// MCP 서버 생성
const server = new Server(
  {
    name: 'kis-mcp-server',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
)

// 툴 목록 정의
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_stock_price',
        description: '한국 주식 현재가를 조회합니다',
        inputSchema: {
          type: 'object',
          properties: {
            stock_code: {
              type: 'string',
              description: '종목코드 (예: 005930)',
            },
          },
          required: ['stock_code'],
        },
      },
      {
        name: 'get_trade_mode',
        description: '현재 투자 모드를 확인합니다 (실전/모의)',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'buy_stock',
        description: '주식을 매수합니다 (모의투자 또는 실전투자)',
        inputSchema: {
          type: 'object',
          properties: {
            account_number: { type: 'string', description: '계좌번호 (8자리)' },
            account_product_code: { type: 'string', description: '계좌상품코드 (기본: 01)' },
            stock_code: { type: 'string', description: '종목코드' },
            quantity: { type: 'number', description: '주문 수량' },
            price: { type: 'number', description: '주문 가격 (0: 시장가)' },
          },
          required: ['account_number', 'stock_code', 'quantity'],
        },
      },
      {
        name: 'sell_stock',
        description: '주식을 매도합니다 (모의투자 또는 실전투자)',
        inputSchema: {
          type: 'object',
          properties: {
            account_number: { type: 'string', description: '계좌번호 (8자리)' },
            account_product_code: { type: 'string', description: '계좌상품코드 (기본: 01)' },
            stock_code: { type: 'string', description: '종목코드' },
            quantity: { type: 'number', description: '주문 수량' },
            price: { type: 'number', description: '주문 가격 (0: 시장가)' },
          },
          required: ['account_number', 'stock_code', 'quantity'],
        },
      },
    ],
  }
})

// 툴 실행 핸들러
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params

  try {
    const isMock = INVESTMENT_TYPE !== 'T'

    if (name === 'get_trade_mode') {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            mode: isMock ? '모의투자' : '실전투자',
            investmentType: INVESTMENT_TYPE,
            baseUrl: BASE_URL,
          }),
        }],
      }
    }

    if (name === 'get_stock_price') {
      const token = await getAccessToken()
      const response = await axios.get(
        `${BASE_URL}/uapi/domestic-stock/v1/quotations/inquire-price`,
        {
          headers: kisHeaders(token, 'FHKST01010100'),
          params: {
            FID_COND_MRKT_DIV_CODE: 'J',
            FID_INPUT_ISCD: args.stock_code,
          },
        }
      )
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(response.data?.output || response.data),
        }],
      }
    }

    if (name === 'buy_stock' || name === 'sell_stock') {
      const isBuy = name === 'buy_stock'
      const trId = isMock
        ? (isBuy ? 'VTTC0802U' : 'VTTC0801U')
        : (isBuy ? 'TTTC0802U' : 'TTTC0801U')

      const token = await getAccessToken()
      const response = await axios.post(
        `${BASE_URL}/uapi/domestic-stock/v1/trading/order-cash`,
        {
          CANO: args.account_number,
          ACNT_PRDT_CD: args.account_product_code || '01',
          PDNO: args.stock_code,
          ORD_DVSN: args.price ? '00' : '01',
          ORD_QTY: String(args.quantity),
          ORD_UNPR: String(args.price || 0),
        },
        { headers: kisHeaders(token, trId) }
      )
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(response.data),
        }],
      }
    }

    return {
      content: [{ type: 'text', text: `알 수 없는 툴: ${name}` }],
      isError: true,
    }
  } catch (error) {
    return {
      content: [{
        type: 'text',
        text: `오류: ${error.message}`,
      }],
      isError: true,
    }
  }
})

// 서버 시작
const transport = new StdioServerTransport()
await server.connect(transport)
console.error('KIS MCP 서버 시작됨 - 투자모드:', INVESTMENT_TYPE === 'T' ? '실전' : '모의')
