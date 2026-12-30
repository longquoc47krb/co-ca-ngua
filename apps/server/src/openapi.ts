/** Mô tả OpenAPI 3.0 của API HTTP, phục vụ Swagger UI tại /docs. Viết tay: sửa route trong auth.ts thì sửa ở đây. */
const err = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});
const ok = (description: string, schema: object) => ({ description, content: { 'application/json': { schema } } });
const body = (schema: object, required = true) => ({ required, content: { 'application/json': { schema } } });
const auth = [{ bearerAuth: [] }];
const profileRes = { allOf: [{ $ref: '#/components/schemas/Ok' }, { type: 'object', properties: { profile: { $ref: '#/components/schemas/Profile' } } }] };
const sessionRes = {
  allOf: [
    { $ref: '#/components/schemas/Ok' },
    { type: 'object', properties: { accessToken: { type: 'string', description: 'JWT ngắn hạn (15 phút), gửi qua header Authorization: Bearer' }, profile: { $ref: '#/components/schemas/Profile' } } },
  ],
};
const rateLimited = err('Quá nhiều yêu cầu (code RATE_LIMITED); có thể kèm header retry-after');
const unauthorized = err('Chưa đăng nhập hoặc phiên hết hạn (code UNAUTHORIZED)');
const reauth = {
  description: 'Xác thực lại bằng mã khôi phục hoặc mật khẩu',
  oneOf: [
    { type: 'object', required: ['recoveryCode'], properties: { recoveryCode: { type: 'string' } } },
    { type: 'object', required: ['password'], properties: { password: { type: 'string' } } },
  ],
};

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Cờ Cá Ngựa — API máy chủ',
    version: '0.1.0',
    description:
      'API HTTP cho tài khoản khách, khôi phục hồ sơ, thiết bị và lịch sử trận.\n\n' +
      '**Phòng và trận đấu chạy qua Socket.IO, không nằm ở đây.** Kết nối bằng `io(url, { auth: { token: accessToken } })`. ' +
      'Sự kiện client gửi: `room:create`, `room:join`, `room:leave`, `room:list`, `room:settings`, `room:addBot`, `room:kick`, `room:swap`, `room:shuffle`, `room:fillBots`, `room:character`, `room:outfit`, `room:color`, `room:teamName`, `room:teamEmblem`, `room:captain`, `ping:send`, `room:ready`, `room:start`, `room:rematch`, `game:action`, `match:resync`, `chat:send`, `emote:send`. ' +
      'Schema đầy đủ: `packages/protocol`.\n\n' +
      '**Đăng nhập:** `POST /api/guest` trả `accessToken` và đặt cookie httpOnly `ccn_rt` (refresh). Bấm **Authorize** và dán `accessToken` để thử các route cần đăng nhập. ' +
      'Mọi lỗi có dạng `{ ok: false, code, message }`. Rate limit: 300 yêu cầu/phút/IP, các route khôi phục chặt hơn.',
  },
  tags: [
    { name: 'Hệ thống' }, { name: 'Phiên' }, { name: 'Tài khoản' }, { name: 'Khôi phục' }, { name: 'Thiết bị' }, { name: 'Lịch sử' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Ok: { type: 'object', properties: { ok: { type: 'boolean', example: true } } },
      Error: {
        type: 'object',
        properties: { ok: { type: 'boolean', example: false }, code: { type: 'string', example: 'UNAUTHORIZED' }, message: { type: 'string' } },
      },
      Profile: {
        type: 'object',
        properties: {
          publicId: { type: 'string' },
          displayName: { type: 'string' },
          hasPassword: { type: 'boolean' },
          recoveryConfirmed: { type: 'boolean' },
          recoveryLast4: { type: 'string' },
          createdAt: { type: 'integer', description: 'ms từ epoch' },
          stats: { type: 'object', properties: { games: { type: 'integer' }, wins: { type: 'integer' }, captures: { type: 'integer' } } },
        },
      },
      MatchSummary: {
        type: 'object',
        description: 'Một trận đã kết thúc (không kèm `actions`)',
        properties: {
          matchId: { type: 'string' }, endedAt: { type: 'integer' }, rulePreset: { type: 'string' }, mapId: { type: 'string' },
          seed: { type: 'string', description: 'Công bố sau trận; đầu trận chỉ có SHA-256 của seed' }, engineVersion: { type: 'integer' }, contentHash: { type: 'string' },
          players: { type: 'array', items: { type: 'object', properties: { seat: { type: 'integer' }, userId: { type: 'string' }, name: { type: 'string' }, bot: { type: 'boolean' } } } },
          ranking: { type: 'array', items: { type: 'integer' }, description: 'Ghế theo thứ hạng, nhất trước' },
          turns: { type: 'integer' }, reason: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: { tags: ['Hệ thống'], summary: 'Kiểm tra máy chủ còn sống', responses: { 200: ok('OK', { type: 'object', properties: { ok: { type: 'boolean' }, rooms: { type: 'integer', description: 'Số phòng đang mở' } } }) } },
    },
    '/api/maps': {
      get: { tags: ['Hệ thống'], summary: 'Danh sách bản đồ', responses: { 200: ok('OK', { type: 'object', properties: { ok: { type: 'boolean' }, maps: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' } } } } } }) } },
    },
    '/api/guest': {
      post: {
        tags: ['Phiên'], summary: 'Tạo hồ sơ khách',
        description: 'Tạo hồ sơ mới và phiên đăng nhập. `recoveryCode` chỉ trả **một lần**; lưu lại để khôi phục hồ sơ. Tối đa 20 hồ sơ/giờ/IP.',
        requestBody: body({ type: 'object', properties: { deviceLabel: { type: 'string', maxLength: 40 } } }, false),
        responses: {
          200: ok('Đã tạo; đặt cookie `ccn_rt`', { allOf: [sessionRes, { type: 'object', properties: { recoveryCode: { type: 'string', example: 'ABCD-EFGH-JKMN-PQRS' } } }] }),
          429: rateLimited,
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Phiên'], summary: 'Làm mới access token',
        description: 'Dùng cookie `ccn_rt` (xoay vòng mỗi lần). Dùng lại token cũ sẽ thu hồi cả phiên.',
        responses: { 200: ok('Token mới', sessionRes), 401: unauthorized },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Phiên'], summary: 'Đăng xuất', security: auth,
        requestBody: body({ type: 'object', properties: { allDevices: { type: 'boolean', description: 'Đăng xuất mọi thiết bị' } } }, false),
        responses: { 200: ok('Đã đăng xuất', { $ref: '#/components/schemas/Ok' }), 401: unauthorized },
      },
    },
    '/api/me': {
      get: { tags: ['Tài khoản'], summary: 'Hồ sơ của tôi', security: auth, responses: { 200: ok('Hồ sơ', profileRes), 401: unauthorized } },
    },
    '/api/account/name': {
      put: {
        tags: ['Tài khoản'], summary: 'Đổi tên hiển thị', security: auth,
        requestBody: body({ type: 'object', required: ['displayName'], properties: { displayName: { type: 'string', minLength: 2, maxLength: 24 } } }),
        responses: { 200: ok('Hồ sơ mới', profileRes), 400: err('Dữ liệu không hợp lệ'), 401: unauthorized },
      },
    },
    '/api/account/password': {
      put: {
        tags: ['Tài khoản'], summary: 'Đặt, đổi hoặc xóa mật khẩu', security: auth,
        description: '`newPassword: null` để xóa mật khẩu. Cần xác thực lại.',
        requestBody: body({ type: 'object', required: ['newPassword', 'reauth'], properties: { newPassword: { type: 'string', nullable: true, minLength: 8, maxLength: 100 }, reauth } }),
        responses: { 200: ok('Hồ sơ mới', profileRes), 400: err('Dữ liệu không hợp lệ'), 401: unauthorized, 403: err('Xác thực lại sai (REAUTH_FAILED)'), 429: rateLimited },
      },
    },
    '/api/recovery/confirm': {
      post: {
        tags: ['Khôi phục'], summary: 'Xác nhận đã lưu mã khôi phục', security: auth,
        requestBody: body({ type: 'object', required: ['last4'], properties: { last4: { type: 'string', description: '4 ký tự cuối của mã', minLength: 4, maxLength: 8 } } }),
        responses: { 200: ok('Hồ sơ mới', profileRes), 400: err('Không khớp (MISMATCH)'), 401: unauthorized },
      },
    },
    '/api/recovery/rotate': {
      post: {
        tags: ['Khôi phục'], summary: 'Đổi mã khôi phục', security: auth,
        description: 'Mã cũ vô hiệu. Mã mới chỉ trả một lần.',
        requestBody: body({ type: 'object', required: ['reauth'], properties: { reauth } }),
        responses: { 200: ok('Mã mới', { allOf: [profileRes, { type: 'object', properties: { recoveryCode: { type: 'string' } } }] }), 401: unauthorized, 403: err('Xác thực lại sai'), 429: rateLimited },
      },
    },
    '/api/recover/code': {
      post: {
        tags: ['Khôi phục'], summary: 'Vào lại hồ sơ bằng mã khôi phục',
        requestBody: body({ type: 'object', required: ['recoveryCode'], properties: { recoveryCode: { type: 'string', minLength: 8, maxLength: 40 }, deviceLabel: { type: 'string', maxLength: 40 } } }),
        responses: { 200: ok('Phiên mới', sessionRes), 401: err('Không tìm thấy hồ sơ (RECOVERY_FAILED)'), 429: rateLimited },
      },
    },
    '/api/recover/password': {
      post: {
        tags: ['Khôi phục'], summary: 'Vào lại hồ sơ bằng mã hồ sơ và mật khẩu',
        description: 'Sai 5 lần thì khóa 15 phút (LOCKED). Thành công thì mã khôi phục cũ vô hiệu và trả mã mới.',
        requestBody: body({ type: 'object', required: ['publicId', 'password'], properties: { publicId: { type: 'string', maxLength: 20 }, password: { type: 'string' }, deviceLabel: { type: 'string', maxLength: 40 } } }),
        responses: {
          200: ok('Phiên mới và mã khôi phục mới', { allOf: [sessionRes, { type: 'object', properties: { recoveryCode: { type: 'string' } } }] }),
          401: err('Sai mã hồ sơ hoặc mật khẩu (RECOVERY_FAILED)'), 429: err('Bị khóa hoặc quá nhiều lần thử'),
        },
      },
    },
    '/api/account/sessions': {
      get: {
        tags: ['Thiết bị'], summary: 'Các thiết bị đang đăng nhập', security: auth,
        responses: {
          200: ok('Danh sách', {
            type: 'object',
            properties: {
              ok: { type: 'boolean' },
              sessions: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, deviceLabel: { type: 'string' }, userAgent: { type: 'string' }, lastSeen: { type: 'integer' }, createdAt: { type: 'integer' }, current: { type: 'boolean' } } } },
            },
          }),
          401: unauthorized,
        },
      },
    },
    '/api/account/sessions/{id}': {
      delete: {
        tags: ['Thiết bị'], summary: 'Đăng xuất một thiết bị', security: auth,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: ok('Đã thu hồi', { $ref: '#/components/schemas/Ok' }), 401: unauthorized, 404: err('Không có thiết bị này') },
      },
    },
    '/api/history': {
      get: {
        tags: ['Lịch sử'], summary: '30 trận gần nhất của tôi', security: auth,
        responses: { 200: ok('Danh sách', { type: 'object', properties: { ok: { type: 'boolean' }, matches: { type: 'array', items: { $ref: '#/components/schemas/MatchSummary' } } } }), 401: unauthorized },
      },
    },
    '/api/history/{id}': {
      get: {
        tags: ['Lịch sử'], summary: 'Một trận, kèm toàn bộ hành động để phát lại', security: auth,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: ok('Trận', { type: 'object', properties: { ok: { type: 'boolean' }, match: { allOf: [{ $ref: '#/components/schemas/MatchSummary' }, { type: 'object', properties: { actions: { type: 'array', items: { type: 'object' } } } }] } } }), 401: unauthorized, 404: err('Không có trận này, hoặc bạn không tham gia') },
      },
    },
  },
} as const;
