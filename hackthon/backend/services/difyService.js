/**
 * Dify API Service - 简化版
 * 提供基础的 Dify Workflow API 调用功能
 */

const axios = require('axios');
const FormData = require('form-data');
require('dotenv').config();

// 从环境变量读取配置
const DIFY_API_BASE = process.env.DIFY_API_BASE || 'https://api.dify.ai/v1';
const DIFY_API_KEY = process.env.DIFY_API_KEY || '';

// 简单的日志工具
const logger = {
  info: (message, data) => {
    console.log(`[INFO] ${message}`, data ? JSON.stringify(data) : '');
  },
  error: (message, data) => {
    console.error(`[ERROR] ${message}`, data ? JSON.stringify(data) : '');
  },
  warn: (message, data) => {
    console.warn(`[WARN] ${message}`, data ? JSON.stringify(data) : '');
  }
};

/**
 * 调用 Dify Workflow API
 * @param {Object} inputs - Workflow 输入参数
 * @param {string} user - 用户标识（可选）
 * @returns {Promise<Object>} Dify API 响应
 */
async function callDifyWorkflow(inputs, user = 'default-user') {
  try {
    logger.info('调用 Dify Workflow API', {
      endpoint: `${DIFY_API_BASE}/workflows/run`,
      inputs: Object.keys(inputs),
      user
    });

    const response = await axios.post(
      `${DIFY_API_BASE}/workflows/run`,
      {
        inputs,
        response_mode: 'blocking', // 阻塞模式，等待完整结果
        user
      },
      {
        headers: {
          'Authorization': `Bearer ${DIFY_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 120000, // 120秒超时
        proxy: false
      }
    );

    logger.info('Dify Workflow API 调用成功', {
      workflow_run_id: response.data.workflow_run_id,
      status: response.data.data?.status
    });

    return response.data;
  } catch (error) {
    logger.error('Dify Workflow API 调用失败', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    throw new Error(`Dify API 调用失败: ${error.message}`);
  }
}

/**
 * 上传文件到 Dify
 * @param {Buffer|Stream} fileBuffer - 文件内容
 * @param {string} filename - 文件名
 * @param {string} user - 用户标识（可选）
 * @returns {Promise<Object>} 上传结果，包含 file_id
 */
async function uploadFile(fileBuffer, filename, user = 'default-user') {
  try {
    logger.info('上传文件到 Dify', { filename, user });

    const formData = new FormData();
    formData.append('file', fileBuffer, filename);
    formData.append('user', user);

    const response = await axios.post(
      `${DIFY_API_BASE}/files/upload`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${DIFY_API_KEY}`,
          ...formData.getHeaders()
        },
        timeout: 60000, // 60秒超时
        proxy: false
      }
    );

    logger.info('文件上传成功', {
      id: response.data.id,
      name: response.data.name
    });

    return response.data;
  } catch (error) {
    logger.error('文件上传失败', {
      message: error.message,
      response: error.response?.data
    });
    throw new Error(`文件上传失败: ${error.message}`);
  }
}

/**
 * 使用文本调用 Workflow
 * @param {string} text - 文本内容
 * @param {Object} extraInputs - 额外的输入参数（可选）
 * @param {string} user - 用户标识（可选）
 * @returns {Promise<Object>} 标准化响应
 */
async function callWithText(text, extraInputs = {}, user = 'default-user') {
  try {
    const inputs = {
      text,
      ...extraInputs
    };

    const response = await callDifyWorkflow(inputs, user);
    
    // 使用标准化方法处理响应
    return normalizeResponse(response);
  } catch (error) {
    logger.error('文本调用失败', { error: error.message });
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 使用文件调用 Workflow
 * @param {Buffer} fileBuffer - 文件Buffer
 * @param {string} filename - 文件名
 * @param {Object} options - 选项
 * @param {string} options.fileInputName - Workflow中文件输入参数的名称（默认'file'）
 * @param {string} options.fileType - 文件类型：'document' 或 'image'（默认'document'）
 * @param {Object} options.extraInputs - 额外的输入参数
 * @param {string} options.user - 用户标识（可选）
 * @returns {Promise<Object>} 标准化响应
 */
async function callWithFile(fileBuffer, filename, options = {}) {
  try {
    const {
      fileInputName = 'file',
      fileType = 'document',
      extraInputs = {},
      user = 'default-user'
    } = options;

    // 1. 上传文件
    const uploadResult = await uploadFile(fileBuffer, filename, user);

    // 2. 构建 Workflow 输入
    const inputs = {
      [fileInputName]: {
        type: fileType,
        transfer_method: 'local_file',
        upload_file_id: uploadResult.id
      },
      ...extraInputs
    };

    // 3. 调用 Workflow
    const response = await callDifyWorkflow(inputs, user);

    // 4. 使用标准化方法处理响应
    const normalized = normalizeResponse(response);
    
    // 添加上传文件的信息
    normalized.metadata.uploaded_file_id = uploadResult.id;
    normalized.metadata.uploaded_filename = uploadResult.name;

    return normalized;
  } catch (error) {
    logger.error('文件调用失败', { error: error.message });
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 解析 Dify 返回的文本内容
 * 提取 <think> 标签中的思考过程和实际回答内容
 * @param {string} text - Dify 返回的原始文本
 * @returns {Object} 解析后的内容 { thinking, answer, fullText }
 */
function parseResponseText(text) {
  if (!text) {
    return {
      thinking: '',
      answer: '',
      fullText: ''
    };
  }

  // 匹配 <think>...</think> 标签
  const thinkRegex = /<think>([\s\S]*?)<\/think>/i;
  const thinkMatch = text.match(thinkRegex);

  let thinking = '';
  let answer = text;

  if (thinkMatch) {
    thinking = thinkMatch[1].trim();
    // 移除 <think> 标签，剩余的就是回答内容
    answer = text.replace(thinkRegex, '').trim();
    // 清理开头的逗号和空格
    answer = answer.replace(/^[,，\s]+/, '');
  }

  return {
    thinking,      // 思考过程
    answer,        // 实际回答（不含思考）
    fullText: text // 完整原文
  };
}

/**
 * 标准化 Dify API 响应
 * 统一处理返回的数据结构，提取 text 字段并解析
 * @param {Object} rawResponse - Dify API 原始响应
 * @returns {Object} 标准化后的响应
 */
function normalizeResponse(rawResponse) {
  // 提取输出数据
  const outputs = rawResponse.data?.outputs || rawResponse.data || {};
  
  // 提取 text 字段
  const responseText = outputs.text || '';
  
  // 解析文本内容
  const parsed = parseResponseText(responseText);

  return {
    success: true,
    // 解析后的内容
    thinking: parsed.thinking,
    answer: parsed.answer,
    fullText: parsed.fullText,
    // 原始输出（可能包含其他字段）
    rawOutputs: outputs,
    // 元数据
    metadata: {
      workflow_run_id: rawResponse.workflow_run_id,
      task_id: rawResponse.task_id,
      elapsed_time: rawResponse.data?.elapsed_time,
      total_tokens: rawResponse.data?.total_tokens,
      status: rawResponse.data?.status
    }
  };
}

/**
 * 健康检查
 * @returns {Object} 配置状态
 */
function healthCheck() {
  return {
    configured: !!DIFY_API_KEY,
    apiBase: DIFY_API_BASE,
    hasApiKey: !!DIFY_API_KEY
  };
}

module.exports = {
  // 基础API
  callDifyWorkflow,
  uploadFile,
  
  // 便捷方法
  callWithText,
  callWithFile,
  
  // 工具函数
  parseResponseText,
  normalizeResponse,
  healthCheck,
  
  // 配置（供调试）
  config: {
    DIFY_API_BASE,
    hasApiKey: !!DIFY_API_KEY
  }
};

