# Dify API 使用指南

## 📋 文件结构

```
backend/
├── services/
│   └── difyService.js    # Dify API 服务
├── .env                   # 环境变量配置
├── server.js             # 主服务器（含 Dify 路由）
└── DIFY_USAGE.md         # 本文档
```

## ⚙️ 配置

确保 `.env` 文件中配置了以下变量：

```env
PORT=5000
NODE_ENV=development

# Dify API 配置
DIFY_API_BASE=https://api.dify.ai/v1
DIFY_API_KEY=app-your-api-key-here
```

## 🚀 启动服务

```bash
cd backend
npm run dev
```

## 📡 API 端点

### 1. 健康检查

检查 Dify 配置状态

**请求：**
```http
GET http://localhost:5000/api/dify/health
```

**响应：**
```json
{
  "status": "success",
  "data": {
    "configured": true,
    "apiBase": "https://api.dify.ai/v1",
    "hasApiKey": true
  }
}
```

### 2. 文本调用

使用文本作为输入调用 Dify Workflow

**请求：**
```http
POST http://localhost:5000/api/dify/call-text
Content-Type: application/json

{
  "text": "你好，这是测试文本",
  "extraInputs": {
    "temperature": 0.7,
    "max_tokens": 1000
  }
}
```

**响应：**
```json
{
  "status": "success",
  "data": {
    "success": true,
    "data": {
      "result": "Workflow 的输出结果"
    },
    "metadata": {
      "workflow_run_id": "xxx",
      "task_id": "xxx",
      "elapsed_time": 1.23,
      "total_tokens": 150
    }
  }
}
```

### 3. 自定义调用

直接传入自定义的 inputs 对象

**请求：**
```http
POST http://localhost:5000/api/dify/call
Content-Type: application/json

{
  "inputs": {
    "query": "你好",
    "context": "这是上下文信息",
    "temperature": 0.8
  },
  "user": "user-123"
}
```

**响应：**
```json
{
  "status": "success",
  "data": {
    "workflow_run_id": "xxx",
    "task_id": "xxx",
    "data": {
      "status": "succeeded",
      "outputs": {
        "result": "输出结果"
      }
    }
  }
}
```

## 💻 代码使用示例

### 示例 1：在其他路由中使用

```javascript
const difyService = require('./services/difyService');

app.post('/api/analyze', async (req, res) => {
  const { content } = req.body;
  
  // 调用 Dify 进行分析
  const result = await difyService.callWithText(content, {
    action: 'analyze',
    language: 'zh-CN'
  });
  
  if (result.success) {
    res.json({
      status: 'success',
      analysis: result.data
    });
  } else {
    res.status(500).json({
      status: 'error',
      message: result.error
    });
  }
});
```

### 示例 2：文件上传处理

```javascript
const difyService = require('./services/difyService');
const multer = require('multer');
const upload = multer();

app.post('/api/process-document', upload.single('file'), async (req, res) => {
  try {
    const fileBuffer = req.file.buffer;
    const filename = req.file.originalname;
    
    // 上传文件并调用 Workflow
    const result = await difyService.callWithFile(
      fileBuffer,
      filename,
      {
        fileInputName: 'document',
        fileType: 'document',
        extraInputs: {
          action: 'extract',
          language: 'zh-CN'
        }
      }
    );
    
    res.json({
      status: 'success',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});
```

### 示例 3：批量处理

```javascript
const difyService = require('./services/difyService');

app.post('/api/batch-process', async (req, res) => {
  const { texts } = req.body;
  
  try {
    const results = await Promise.all(
      texts.map(text => difyService.callWithText(text))
    );
    
    res.json({
      status: 'success',
      results: results
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});
```

## 🧪 使用 Postman/Thunder Client 测试

### 测试 1：健康检查
```
GET http://localhost:5000/api/dify/health
```

### 测试 2：文本调用
```
POST http://localhost:5000/api/dify/call-text
Content-Type: application/json

{
  "text": "请分析这段文本的情感倾向"
}
```

### 测试 3：带额外参数
```
POST http://localhost:5000/api/dify/call
Content-Type: application/json

{
  "inputs": {
    "query": "什么是人工智能？",
    "temperature": 0.7,
    "max_tokens": 500
  },
  "user": "test-user"
}
```

## 🔧 进阶配置

### 修改超时时间

在 `difyService.js` 中：

```javascript
timeout: 120000, // 120秒，可根据需要调整
```

### 修改响应模式

```javascript
response_mode: 'blocking', // 'blocking' 或 'streaming'
```

### 添加错误重试

```javascript
async function callWithRetry(inputs, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await difyService.callDifyWorkflow(inputs);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

## 📝 注意事项

1. **API Key 安全**：不要将 `.env` 文件提交到版本控制
2. **超时处理**：对于长时间运行的 Workflow，可能需要调整超时时间
3. **错误处理**：建议在生产环境中添加更完善的错误处理和日志记录
4. **速率限制**：注意 Dify API 的调用频率限制

## 🐛 常见问题

### 问题 1：401 Unauthorized
**解决**：检查 `.env` 中的 `DIFY_API_KEY` 是否正确

### 问题 2：超时错误
**解决**：增加 `timeout` 配置或检查网络连接

### 问题 3：文件上传失败
**解决**：确保文件格式符合 Dify 支持的类型

## 📚 更多信息

- Dify 官方文档：https://docs.dify.ai/
- API 参考：https://docs.dify.ai/api-reference

