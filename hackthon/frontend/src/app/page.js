'use client';

import { useState, useRef } from 'react';
import axios from 'axios';
import { Document, Paragraph, TextRun, HeadingLevel, AlignmentType, Packer } from 'docx';
import { saveAs } from 'file-saver';

export default function Home() {
  // 问卷数据状态
  const [formData, setFormData] = useState({
    // 基础信息
    companyName: '',
    companyCountry: '',
    businessType: '',
    
    // 数据收集
    dataSources: [],
    dataTypes: [],
    collectionPurpose: [],
    
    // 数据处理
    dataUsage: '',
    legalBasis: [],
    aiAnalysis: '',
    
    // 数据共享
    thirdPartySharing: '',
    thirdPartyTypes: [],
    crossBorderTransfer: '',
    
    // 用户权利
    userRightsMethods: [],
    contactEmail: '',
  });

  // 当前步骤
  const [currentStep, setCurrentStep] = useState(0);
  
  // 其他状态
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('questionnaire'); // 'questionnaire' or 'freeform'
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // 问卷步骤定义
  const steps = [
    {
      title: '基础信息',
      icon: '🏢',
      description: '了解您的公司基本情况',
    },
    {
      title: '数据收集',
      icon: '📊',
      description: '您收集哪些类型的数据',
    },
    {
      title: '数据处理',
      icon: '⚙️',
      description: '数据如何被使用和处理',
    },
    {
      title: '数据共享',
      icon: '🔄',
      description: '是否与第三方共享数据',
    },
    {
      title: '用户权利',
      icon: '👤',
      description: '用户如何管理其数据',
    },
  ];

  // 处理表单字段变化
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 处理多选字段
  const handleMultiSelect = (field, value) => {
    setFormData(prev => {
      const currentValues = prev[field];
      if (currentValues.includes(value)) {
        return { ...prev, [field]: currentValues.filter(v => v !== value) };
      } else {
        return { ...prev, [field]: [...currentValues, value] };
      }
    });
  };

  // 验证当前步骤
  const validateStep = (step) => {
    switch (step) {
      case 0:
        return formData.companyName && formData.companyCountry && formData.businessType;
      case 1:
        return formData.dataSources.length > 0 && formData.dataTypes.length > 0 && formData.collectionPurpose.length > 0;
      case 2:
        return formData.dataUsage && formData.legalBasis.length > 0 && formData.aiAnalysis;
      case 3:
        return formData.thirdPartySharing && formData.crossBorderTransfer;
      case 4:
        return formData.userRightsMethods.length > 0 && formData.contactEmail;
      default:
        return true;
    }
  };

  // 生成提交文本
  const generateSubmissionText = () => {
    return `
=== 企业隐私政策信息收集表 ===

【基础信息】
公司名称: ${formData.companyName}
公司注册地址（国家）: ${formData.companyCountry}
公司主要业务类型: ${formData.businessType}

【数据收集】
数据来源: ${formData.dataSources.join(', ')}
收集的数据类型: ${formData.dataTypes.join(', ')}
收集目的: ${formData.collectionPurpose.join(', ')}

【数据处理】
数据使用方式: ${formData.dataUsage}
处理的法律依据: ${formData.legalBasis.join(', ')}
是否涉及AI分析或推荐: ${formData.aiAnalysis}

【数据共享】
是否与第三方共享数据: ${formData.thirdPartySharing}
${formData.thirdPartySharing === '是' ? `第三方类型: ${formData.thirdPartyTypes.join(', ')}` : ''}
是否涉及跨境传输: ${formData.crossBorderTransfer}

【用户权利】
用户删除或修改信息的方式: ${formData.userRightsMethods.join(', ')}
联系邮箱（DPO或客服）: ${formData.contactEmail}

=== 请基于以上信息生成专业的隐私政策文档 ===
`.trim();
  };

  // 提交问卷
  const handleSubmitQuestionnaire = async () => {
    if (!validateStep(currentStep)) {
      setError('请填写当前步骤的所有必填项');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      const submissionText = generateSubmissionText();
      formData.append('text', submissionText);
      formData.append('user', 'web-user');

      const response = await axios.post('http://localhost:5000/api/dify/process', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setResult(response.data.data);
      } else {
        setError(response.data.error?.message || '处理失败');
      }
    } catch (err) {
      console.error('提交错误:', err);
      setError(err.response?.data?.error?.message || err.message || '请求失败，请检查后端服务是否运行');
    } finally {
      setIsLoading(false);
    }
  };

  // 处理自由输入模式的提交
  const handleSubmitFreeform = async () => {
    if (!text && !file) {
      setError('请输入文本或上传文件');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      
      if (file) {
        formData.append('file', file);
      } else if (text) {
        formData.append('text', text);
      }
      
      formData.append('user', 'web-user');

      const response = await axios.post('http://localhost:5000/api/dify/process', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setResult(response.data.data);
      } else {
        setError(response.data.error?.message || '处理失败');
      }
    } catch (err) {
      console.error('提交错误:', err);
      setError(err.response?.data?.error?.message || err.message || '请求失败，请检查后端服务是否运行');
    } finally {
      setIsLoading(false);
    }
  };

  // 文件处理函数
  const handleFileSelect = (selectedFile) => {
    setFile(selectedFile);
    setText('');
    setError(null);
  };

  // 下载为Word文档
  const downloadAsWord = async () => {
    if (!result || !result.answer) {
      alert('没有可下载的内容');
      return;
    }

    try {
      // 解析文本内容，按行和段落处理
      const content = result.answer;
      const lines = content.split('\n');
      
      const documentChildren = [];
      
      // 添加标题
      documentChildren.push(
        new Paragraph({
          text: '隐私政策',
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: {
            after: 400,
          },
        })
      );

      // 处理每一行
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (!line) {
          // 空行，添加间距
          documentChildren.push(
            new Paragraph({
              text: '',
              spacing: { after: 200 },
            })
          );
          continue;
        }

        // 检测是否是标题（以数字开头，如 "1. "、"1.1 " 等）
        const isSectionTitle = /^\d+\.(\d+\.?)*\s+/.test(line);
        // 检测是否是子标题（以"（"或"("开头）
        const isSubTitle = /^[（(]\d+[）)]/.test(line);
        
        if (isSectionTitle) {
          // 主要章节标题
          documentChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  bold: true,
                  size: 28, // 14pt
                }),
              ],
              spacing: {
                before: 300,
                after: 200,
              },
            })
          );
        } else if (isSubTitle) {
          // 子标题
          documentChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  bold: true,
                  size: 24, // 12pt
                }),
              ],
              spacing: {
                before: 200,
                after: 100,
              },
            })
          );
        } else if (line.startsWith('- ') || line.startsWith('• ')) {
          // 列表项
          documentChildren.push(
            new Paragraph({
              text: line,
              bullet: {
                level: 0,
              },
              spacing: {
                after: 100,
              },
            })
          );
        } else {
          // 普通段落
          documentChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  size: 22, // 11pt
                }),
              ],
              spacing: {
                after: 150,
              },
            })
          );
        }
      }

      // 如果有公司名称，添加到页脚
      let footerText = '本文档由隐私政策生成器自动生成';
      if (formData.companyName) {
        footerText = `${formData.companyName} - ${footerText}`;
      }

      documentChildren.push(
        new Paragraph({
          text: '',
          spacing: { before: 400 },
        })
      );
      
      documentChildren.push(
        new Paragraph({
          children: [
            new TextRun({
              text: footerText,
              size: 18, // 9pt
              italics: true,
              color: '666666',
            }),
          ],
          alignment: AlignmentType.CENTER,
        })
      );

      // 创建文档
      const doc = new Document({
        sections: [{
          properties: {},
          children: documentChildren,
        }],
      });

      // 生成并下载
      const blob = await Packer.toBlob(doc);
      const fileName = formData.companyName 
        ? `${formData.companyName}_隐私政策.docx`
        : `隐私政策_${new Date().toISOString().split('T')[0]}.docx`;
      
      saveAs(blob, fileName);
      
    } catch (error) {
      console.error('生成Word文档失败:', error);
      alert('生成Word文档失败，请重试');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  // 渲染问卷步骤内容
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                公司名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => handleInputChange('companyName', e.target.value)}
                placeholder="例如：某某科技有限公司"
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                公司注册地址（国家） <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.companyCountry}
                onChange={(e) => handleInputChange('companyCountry', e.target.value)}
                placeholder="例如：中国"
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">用于判断是否受GDPR直接约束</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                公司主要业务类型 <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.businessType}
                onChange={(e) => handleInputChange('businessType', e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                <option value="">请选择业务类型</option>
                <option value="电商">电商</option>
                <option value="SaaS">SaaS</option>
                <option value="社交">社交</option>
                <option value="金融科技">金融科技</option>
                <option value="其他">其他</option>
              </select>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                数据来源 <span className="text-red-500">*</span> <span className="text-xs text-gray-500">(可多选)</span>
              </label>
              <div className="space-y-2">
                {['网站', 'App', '表单', '第三方平台'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.dataSources.includes(option)}
                      onChange={() => handleMultiSelect('dataSources', option)}
                      className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                收集的数据类型 <span className="text-red-500">*</span> <span className="text-xs text-gray-500">(可多选)</span>
              </label>
              <div className="space-y-2">
                {['姓名', '邮箱', '电话', 'IP地址', 'Cookies', '支付信息'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.dataTypes.includes(option)}
                      onChange={() => handleMultiSelect('dataTypes', option)}
                      className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                收集目的 <span className="text-red-500">*</span> <span className="text-xs text-gray-500">(可多选)</span>
              </label>
              <div className="space-y-2">
                {['注册登录', '支付交易', '服务运营', '营销推广'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.collectionPurpose.includes(option)}
                      onChange={() => handleMultiSelect('collectionPurpose', option)}
                      className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                数据使用方式 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.dataUsage}
                onChange={(e) => handleInputChange('dataUsage', e.target.value)}
                placeholder="例如：用于账户验证与客户支持、个性化推荐、服务改进等"
                rows={4}
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                处理的法律依据 <span className="text-red-500">*</span> <span className="text-xs text-gray-500">(可多选)</span>
              </label>
              <div className="space-y-2">
                {['用户同意', '合同履行', '法定义务'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.legalBasis.includes(option)}
                      onChange={() => handleMultiSelect('legalBasis', option)}
                      className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                是否涉及AI分析或推荐 <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                {['是', '否'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="radio"
                      name="aiAnalysis"
                      checked={formData.aiAnalysis === option}
                      onChange={() => handleInputChange('aiAnalysis', option)}
                      className="w-5 h-5 text-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                是否与第三方共享数据 <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                {['是', '否'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="radio"
                      name="thirdPartySharing"
                      checked={formData.thirdPartySharing === option}
                      onChange={() => handleInputChange('thirdPartySharing', option)}
                      className="w-5 h-5 text-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.thirdPartySharing === '是' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  第三方类型 <span className="text-xs text-gray-500">(可多选)</span>
                </label>
                <div className="space-y-2">
                  {['支付', '物流', '分析工具', '云服务'].map(option => (
                    <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                      <input
                        type="checkbox"
                        checked={formData.thirdPartyTypes.includes(option)}
                        onChange={() => handleMultiSelect('thirdPartyTypes', option)}
                        className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                是否涉及跨境传输 <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                {['是', '否'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="radio"
                      name="crossBorderTransfer"
                      checked={formData.crossBorderTransfer === option}
                      onChange={() => handleInputChange('crossBorderTransfer', option)}
                      className="w-5 h-5 text-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                用户删除或修改信息的方式 <span className="text-red-500">*</span> <span className="text-xs text-gray-500">(可多选)</span>
              </label>
              <div className="space-y-2">
                {['邮箱', '在线表单', '客服电话', '账户设置'].map(option => (
                  <label key={option} className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.userRightsMethods.includes(option)}
                      onChange={() => handleMultiSelect('userRightsMethods', option)}
                      className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 text-gray-700 dark:text-gray-300">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                联系邮箱（DPO或客服） <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formData.contactEmail}
                onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                placeholder="例如：privacy@company.com"
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">用于"联系我们"章节</p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 头部 */}
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-white mb-4">
            🎯 隐私政策智能生成系统
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-2">
            通过智能问卷收集信息，自动生成专业的隐私政策文档
          </p>
          
          {/* 模式切换 */}
          <div className="flex justify-center gap-4 mt-6">
            <button
              onClick={() => setMode('questionnaire')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                mode === 'questionnaire'
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              📋 智能问卷模式
            </button>
            <button
              onClick={() => setMode('freeform')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                mode === 'freeform'
                  ? 'bg-blue-500 text-white shadow-lg'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              ✍️ 自由输入模式
            </button>
          </div>
        </header>

        {/* 问卷模式 */}
        {mode === 'questionnaire' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：进度导航 */}
            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 sticky top-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-6">填写进度</h2>
                <div className="space-y-4">
                  {steps.map((step, index) => (
                    <div
                      key={index}
                      onClick={() => setCurrentStep(index)}
                      className={`p-4 rounded-lg cursor-pointer transition-all ${
                        currentStep === index
                          ? 'bg-blue-500 text-white shadow-lg scale-105'
                          : validateStep(index)
                          ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/30'
                          : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{step.icon}</span>
                        <div className="flex-1">
                          <div className="font-semibold">{step.title}</div>
                          <div className="text-xs mt-1 opacity-90">{step.description}</div>
                        </div>
                        {validateStep(index) && currentStep !== index && (
                          <span className="text-xl">✓</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 中间：表单内容 */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl">{steps[currentStep].icon}</span>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                      {steps[currentStep].title}
                    </h2>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 ml-12">
                    {steps[currentStep].description}
          </p>
        </div>

                {/* 步骤内容 */}
                {renderStepContent()}

                {/* 导航按钮 */}
                <div className="flex justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                    className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    ← 上一步
                  </button>
                  
                  {currentStep < steps.length - 1 ? (
                    <button
                      onClick={() => {
                        if (validateStep(currentStep)) {
                          setCurrentStep(currentStep + 1);
                          setError(null);
                        } else {
                          setError('请填写当前步骤的所有必填项');
                        }
                      }}
                      className="px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-all"
                    >
                      下一步 →
                    </button>
                  ) : (
                    <button
                      onClick={handleSubmitQuestionnaire}
                      disabled={isLoading || !validateStep(currentStep)}
                      className="px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
                    >
                      {isLoading ? '生成中...' : '🚀 生成隐私政策'}
                    </button>
                  )}
                </div>

                {/* 错误提示 */}
                {error && (
                  <div className="mt-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-lg">
                    <p className="text-red-600 dark:text-red-400">{error}</p>
                  </div>
                )}
              </div>

              {/* 结果展示 */}
              {result && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                      <span>📄</span>
                      生成的隐私政策
                    </h2>
                    <button
                      onClick={downloadAsWord}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      下载为Word文档
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {/* 隐私政策文档 - 放在最前面 */}
                    {result.answer && (
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                        <h3 className="font-semibold text-green-800 dark:text-green-300 mb-2 flex items-center gap-2">
                          <span>💎</span>
                          隐私政策文档
                        </h3>
                        <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                          {result.answer}
                        </div>
                      </div>
                    )}

                    {/* AI思考链路 - 可折叠，放在下方 */}
                    {result.thinking && (
                      <details className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <summary className="font-semibold text-blue-800 dark:text-blue-300 cursor-pointer hover:text-blue-600 dark:hover:text-blue-500 transition-colors flex items-center gap-2">
                          <span>🧠</span>
                          查看 AI 思考链路
                        </summary>
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap text-sm leading-relaxed mt-3">
                          {result.thinking}
                        </p>
                      </details>
                    )}

                    {/* 完整文本 - 继续保持可折叠 */}
                    {result.fullText && result.fullText !== result.answer && (
                      <details className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                        <summary className="font-semibold text-gray-800 dark:text-gray-200 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                          📄 查看完整文本
                        </summary>
                        <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap text-sm mt-3 leading-relaxed">
                          {result.fullText}
                        </p>
                      </details>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* 自由输入模式 */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 左侧：输入区域 */}
            <div className="space-y-6">
              {/* 文本输入 */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                  <span>📝</span>
                  文本输入
                </h2>
                <textarea
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setFile(null);
                  }}
                  placeholder="粘贴您的隐私政策信息或产品数据..."
                  className="w-full h-64 p-4 border-2 border-gray-200 dark:border-gray-600 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                  disabled={!!file}
                />
              </div>

              {/* 文件上传 */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                  <span>📁</span>
                  文件上传
                </h2>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !text && fileInputRef.current?.click()}
                  className={`border-3 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-blue-400'
                  } ${text ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={(e) => handleFileSelect(e.target.files[0])}
                    className="hidden"
                    disabled={!!text}
                  />
                  {file ? (
                    <div className="space-y-3">
                      <div className="text-5xl">✅</div>
                      <p className="text-lg font-medium text-gray-800 dark:text-white">{file.name}</p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        移除文件
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-5xl">📤</div>
                      <p className="text-lg font-medium text-gray-800 dark:text-white">
                        拖拽文件或点击上传
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* 提交按钮 */}
              <button
                onClick={handleSubmitFreeform}
                disabled={isLoading || (!text && !file)}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
              >
                {isLoading ? '处理中...' : '🚀 开始分析'}
              </button>
            </div>

            {/* 右侧：结果展示 */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                  <span>📊</span>
                  分析结果
                </h2>
                {result && !isLoading && (
                  <button
                    onClick={downloadAsWord}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    下载Word
                  </button>
                )}
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-lg">
                  <p className="text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              {isLoading && (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
                  <p className="mt-4 text-gray-600 dark:text-gray-400">AI正在分析...</p>
                </div>
              )}

              {result && !isLoading && (
                <div className="space-y-4">
                  {/* 分析结果 - 放在最前面 */}
                  {result.answer && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                      <h3 className="font-semibold text-green-800 dark:text-green-300 mb-2">💎 分析结果</h3>
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                        {result.answer}
                      </p>
                    </div>
                  )}

                  {/* AI思考 - 可折叠，放在下方 */}
                  {result.thinking && (
                    <details className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                      <summary className="font-semibold text-blue-800 dark:text-blue-300 cursor-pointer hover:text-blue-600 dark:hover:text-blue-500 transition-colors">
                        🧠 查看 AI 思考链路
                      </summary>
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap text-sm mt-3">
                        {result.thinking}
                      </p>
                    </details>
                  )}
                </div>
              )}

              {!result && !isLoading && !error && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="text-6xl opacity-50 mb-4">🤖</div>
                  <p className="text-gray-600 dark:text-gray-400">等待输入内容...</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 底部提示 */}
        <footer className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8 space-y-2">
          <p className="font-medium">🚀 隐私政策智能生成系统</p>
          <p className="text-xs">
            💡 智能问卷引导 | 🤖 AI自动生成 | 🧠 专业合规建议 | 💎 一键导出文档
          </p>
        </footer>
        </div>
    </div>
  );
}
