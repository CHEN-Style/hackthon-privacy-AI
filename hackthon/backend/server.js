const express = require('express');
const cors = require('cors');
const multer = require('multer');
const difyService = require('./services/difyService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// 配置文件上传（内存存储）
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB限制
});

// 中间件
app.use(cors());
app.use(express.json());

// 测试路由
app.get('/api', (req, res) => {
  res.json({ message: '欢迎使用API!' });
});

app.get('/api/test', (req, res) => {
  res.json({ 
    status: 'success',
    data: { message: 'Backend is working!' }
  });
});

// ========== Dify API 路由 ==========

// 统一处理端点 - 接收文本或文件
app.post('/api/dify/process', upload.single('file'), async (req, res) => {
  try {
    const { text, user } = req.body;
    const file = req.file;

    console.log('\n========== Dify 处理请求 ==========');
    console.log('文本内容:', text ? `${text.substring(0, 50)}...` : '无');
    console.log('文件信息:', file ? `${file.originalname} (${file.size} bytes)` : '无');
    console.log('用户ID:', user || 'default-user');

    // 验证：必须提供文本或文件
    if (!text && !file) {
      return res.status(400).json({
        success: false,
        error: {
          message: '请提供文本内容或上传文件'
        }
      });
    }

    let result;

    if (file) {
      // 处理文件上传
      console.log('处理文件:', file.originalname);
      
      // 判断文件类型
      const isImage = file.mimetype.startsWith('image/');
      const fileType = isImage ? 'image' : 'document';
      
      result = await difyService.callWithFile(
        file.buffer,
        file.originalname,
        {
          fileInputName: 'file',
          fileType: fileType,
          extraInputs: {},
          user: user || 'default-user'
        }
      );
    } else if (text) {
      // 处理文本输入
      console.log('处理文本输入');
      result = await difyService.callWithText(text, {}, user || 'default-user');
    }

    if (!result.success) {
      console.error('Dify处理失败:', result.error);
      return res.status(500).json({
        success: false,
        error: {
          message: result.error || '处理失败'
        }
      });
    }

    console.log('处理成功!');
    console.log('- 思考内容:', result.thinking ? `${result.thinking.substring(0, 50)}...` : '无');
    console.log('- 回答内容:', result.answer ? `${result.answer.substring(0, 50)}...` : '无');
    console.log('====================================\n');

    // 返回统一格式
    res.json({
      success: true,
      data: {
        thinking: result.thinking,
        answer: result.answer,
        fullText: result.fullText,
        rawOutputs: result.rawOutputs
      },
      metadata: result.metadata
    });

  } catch (error) {
    console.error('处理请求错误:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      }
    });
  }
});

// Dify 健康检查
app.get('/api/dify/health', (req, res) => {
  const health = difyService.healthCheck();
  res.json({
    status: 'success',
    data: health
  });
});

// Dify 测试端点 - 发送消息并获取处理后的信息
app.post('/api/dify/test-message', async (req, res) => {
  try {
    const { message, user } = req.body;
    
    if (!message) {
      return res.status(400).json({
        status: 'error',
        message: '缺少 message 参数',
        example: {
          message: "你的问题或消息内容",
          user: "test-user (可选)"
        }
      });
    }

    console.log('\n========== 测试 Dify API ==========');
    console.log('收到消息:', message);
    console.log('用户ID:', user || 'default-user');

    // 调用 Dify Workflow
    const result = await difyService.callWithText(
      message, 
      {}, 
      user || 'test-user'
    );

    if (!result.success) {
      console.error('调用失败:', result.error);
      return res.status(500).json({
        status: 'error',
        message: result.error
      });
    }

    console.log('调用成功!');
    console.log('- 思考过程长度:', result.thinking.length, '字符');
    console.log('- 回答内容长度:', result.answer.length, '字符');
    console.log('- Token使用:', result.metadata.total_tokens);
    console.log('====================================\n');

    // 返回结构化的响应
    res.json({
      status: 'success',
      data: {
        // 解析后的内容
        thinking: result.thinking,        // AI 的思考过程
        answer: result.answer,            // AI 的回答（不含思考）
        fullText: result.fullText,        // 完整原文
        
        // 元数据
        metadata: {
          workflow_run_id: result.metadata.workflow_run_id,
          elapsed_time: result.metadata.elapsed_time,
          total_tokens: result.metadata.total_tokens,
          status: result.metadata.status
        }
      },
      
      // 提供使用建议
      usage: {
        thinking_available: result.thinking.length > 0,
        answer_length: result.answer.length,
        tips: result.thinking.length > 0 
          ? '响应包含思考过程和回答内容' 
          : '响应仅包含回答内容'
      }
    });
  } catch (error) {
    console.error('测试端点错误:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Dify 文本调用（原始端点）
app.post('/api/dify/call-text', async (req, res) => {
  try {
    const { text, extraInputs, user } = req.body;
    
    if (!text) {
      return res.status(400).json({
        status: 'error',
        message: '缺少 text 参数'
      });
    }

    const result = await difyService.callWithText(text, extraInputs, user);
    
    res.json({
      status: result.success ? 'success' : 'error',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});

// Dify 自定义调用（直接传入 inputs）
app.post('/api/dify/call', async (req, res) => {
  try {
    const { inputs, user } = req.body;
    
    if (!inputs) {
      return res.status(400).json({
        status: 'error',
        message: '缺少 inputs 参数'
      });
    }

    const result = await difyService.callDifyWorkflow(inputs, user);
    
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

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log('Dify配置状态:', difyService.config);
});