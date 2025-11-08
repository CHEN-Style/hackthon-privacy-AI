# Postman 测试指南 - Dify API 集成

## 🎯 测试端点

### 端点信息
- **URL**: `http://localhost:5000/api/dify/test-message`
- **方法**: `POST`
- **Content-Type**: `application/json`

---

## 📝 使用 Postman 测试

### 1️⃣ 基础测试请求

**请求体 (Body - raw - JSON)**:
```json
{
  "message": "什么是人工智能？请简单解释一下。",
  "user": "test-user-001"
}
```

**参数说明**:
- `message` (必填): 你想发送给 AI 的消息内容
- `user` (可选): 用户标识，用于追踪和日志记录，默认为 "test-user"

---

### 2️⃣ 预期响应格式

**成功响应 (200 OK)**:
```json
{
  "status": "success",
  "data": {
    "thinking": "让我分析一下如何简单解释AI...",
    "answer": "人工智能(AI)是指让计算机模拟人类智能的技术...",
    "fullText": "<think>让我分析一下如何简单解释AI...</think>人工智能(AI)是指让计算机模拟人类智能的技术...",
    "metadata": {
      "workflow_run_id": "abc-123-def",
      "elapsed_time": 2.5,
      "total_tokens": 150,
      "status": "succeeded"
    }
  },
  "usage": {
    "thinking_available": true,
    "answer_length": 128,
    "tips": "响应包含思考过程和回答内容"
  }
}
```

**响应字段说明**:

| 字段 | 类型 | 说明 |
|------|------|------|
| `status` | string | 请求状态: "success" 或 "error" |
| `data.thinking` | string | AI 的思考过程 (从 `<think>` 标签中提取) |
| `data.answer` | string | AI 的实际回答 (不含思考过程) |
| `data.fullText` | string | 完整的原始响应文本 |
| `data.metadata.workflow_run_id` | string | Dify 工作流运行 ID |
| `data.metadata.elapsed_time` | number | 执行耗时 (秒) |
| `data.metadata.total_tokens` | number | 使用的总 Token 数 |
| `usage.thinking_available` | boolean | 是否包含思考过程 |

---

### 3️⃣ 错误处理

**缺少参数 (400 Bad Request)**:
```json
{
  "status": "error",
  "message": "缺少 message 参数",
  "example": {
    "message": "你的问题或消息内容",
    "user": "test-user (可选)"
  }
}
```

**服务器错误 (500 Internal Server Error)**:
```json
{
  "status": "error",
  "message": "Dify API 调用失败: timeout exceeded"
}
```

---

## 🧪 测试用例示例

### 测试用例 1: 简单问答
```json
{
  "message": "今天天气怎么样？"
}
```

### 测试用例 2: 复杂推理
```json
{
  "message": "如果我有100元，买了3个苹果每个5元，还剩多少钱？"
}
```

### 测试用例 3: 创意写作
```json
{
  "message": "写一首关于春天的短诗"
}
```

### 测试用例 4: 技术问题
```json
{
  "message": "解释一下 RESTful API 的设计原则"
}
```

---

## 🔍 Postman 配置步骤

### Step 1: 创建新请求
1. 打开 Postman
2. 点击 "New" → "HTTP Request"
3. 设置方法为 `POST`
4. 输入 URL: `http://localhost:5000/api/dify/test-message`

### Step 2: 设置请求头
在 Headers 标签页添加:
```
Content-Type: application/json
```

### Step 3: 设置请求体
1. 选择 "Body" 标签
2. 选择 "raw" 格式
3. 选择 "JSON" 类型
4. 粘贴测试 JSON

### Step 4: 发送请求
1. 点击 "Send" 按钮
2. 查看响应内容
3. 在后端控制台查看详细日志

---

## 📊 控制台日志示例

发送请求后，后端会在控制台输出详细信息：

```
========== 测试 Dify API ==========
收到消息: 什么是人工智能？
用户ID: test-user-001
[INFO] 调用 Dify Workflow API {"endpoint":"https://api.dify.ai/v1/workflows/run","inputs":["text"],"user":"test-user-001"}
[INFO] Dify Workflow API 调用成功 {"workflow_run_id":"abc-123","status":"succeeded"}
调用成功!
- 思考过程长度: 85 字符
- 回答内容长度: 128 字符
- Token使用: 150
====================================
```

---

## 🛠️ 其他可用端点

### 健康检查
- **URL**: `GET http://localhost:5000/api/dify/health`
- **说明**: 检查 Dify API 配置状态

```bash
# cURL 示例
curl http://localhost:5000/api/dify/health
```

### 原始文本调用
- **URL**: `POST http://localhost:5000/api/dify/call-text`
- **说明**: 原始的文本调用接口（未经过特殊处理）

```json
{
  "text": "你的消息",
  "extraInputs": {},
  "user": "test-user"
}
```

---

## ⚙️ 环境要求

确保 `.env` 文件配置正确：

```env
PORT=5000
DIFY_API_KEY=app-your-api-key-here
DIFY_API_BASE=https://api.dify.ai/v1
```

---

## 🚀 快速开始

1. **启动后端服务**:
```bash
cd backend
npm install
npm start
```

2. **验证服务运行**:
```bash
curl http://localhost:5000/api/test
```

3. **使用 Postman 测试**:
   - 导入上述配置
   - 发送测试请求
   - 查看结构化响应

---

## 💡 提示

- ✅ `thinking` 字段包含 AI 的内部推理过程，可用于调试
- ✅ `answer` 字段是清理后的回答，适合直接展示给用户
- ✅ `fullText` 保留了完整的原始响应
- ✅ 查看控制台日志可获取更多调试信息
- ✅ 使用不同的 `user` 值可以追踪不同会话

---

## 📞 问题排查

### 问题 1: Connection refused
**原因**: 后端服务未启动  
**解决**: 运行 `npm start` 启动服务

### 问题 2: "缺少 message 参数"
**原因**: 请求体格式不正确  
**解决**: 确保使用 JSON 格式，且包含 `message` 字段

### 问题 3: "Dify API 调用失败"
**原因**: API Key 未配置或无效  
**解决**: 检查 `.env` 文件中的 `DIFY_API_KEY`

### 问题 4: 超时错误
**原因**: Dify API 响应慢  
**解决**: 检查网络连接，或增加超时时间

---

## 📚 相关文档

- [Dify API 文档](https://docs.dify.ai)
- [Express.js 文档](https://expressjs.com)
- [Postman 学习中心](https://learning.postman.com)

