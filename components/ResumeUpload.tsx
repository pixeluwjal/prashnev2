// components/ResumeUpload.tsx
'use client';
import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import toast from 'react-hot-toast';

// Type definitions
interface ParsedResumeData {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  experience?: number;
  education?: string[];
  summary?: string;
  [key: string]: any;
}

interface ResumeUploadProps {
  onUploadSuccess?: () => void;
}

interface CandidateDocument {
  hrId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedAt: Date;
  parsed: boolean;
  parsedData: ParsedResumeData;
  rawText: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: number;
  education: string[];
  summary: string;
  matchedJDs: any[];
  status: string;
}

export default function ResumeUpload({ onUploadSuccess }: ResumeUploadProps) {
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [parsing, setParsing] = useState<boolean>(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuthStore();

  // Initialize PDF worker - this is REQUIRED for browser environments
  const initializePDFWorker = useCallback(async () => {
    try {
      const { PDFParse } = await import('pdf-parse');
      
      // Set the worker source for PDF.js - THIS IS REQUIRED
      PDFParse.setWorker('https://cdn.jsdelivr.net/npm/pdf-parse@latest/dist/pdf-parse/web/pdf.worker.mjs');
      
      return PDFParse;
    } catch (error) {
      console.error('Failed to initialize PDF worker:', error);
      throw new Error('PDF processing initialization failed');
    }
  }, []);

  const handleFileSelect = useCallback((file: File | null) => {
    if (!file) return;

    // Check file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const isAllowedType = allowedTypes.includes(file.type) || 
                         ['pdf', 'doc', 'docx', 'txt'].includes(fileExtension || '');

    if (!isAllowedType) {
      toast.error('Please upload a PDF, Word document, or text file');
      return;
    }

    // Check file size (10MB max for production)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size should be less than 10MB');
      return;
    }

    setSelectedFile(file);
    setExtractedText(''); // Reset previous extracted text
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFileSelect(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  }, [handleFileSelect]);

  const parseResumeWithGemini = async (textContent: string, fileName: string): Promise<ParsedResumeData> => {
    try {
      const response = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: textContent,
          fileName: fileName 
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to parse resume');
      }

      const data = await response.json();
      return data.parsedData;
    } catch (error) {
      console.error('Error parsing resume:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to parse resume with AI');
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      console.log('Starting PDF text extraction...');
      
      // Initialize PDF worker first - THIS IS REQUIRED
      const PDFParse = await initializePDFWorker();
      
      // Convert file to ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      
      // Create parser instance with file data
      const parser = new PDFParse({ data: arrayBuffer });
      
      // Extract text using the new API
      const result = await parser.getText();
      
      // Always destroy the parser to free memory
      await parser.destroy();
      
      console.log('PDF text extraction completed:', result.text.length, 'characters');
      
      return result.text;
    } catch (error) {
      console.error('PDF extraction error:', error);
      throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const extractTextFromDOCX = async (file: File): Promise<string> => {
    try {
      console.log('Starting DOCX text extraction...');
      
      // Dynamic import for mammoth
      const mammothModule = await import('mammoth');
      const mammoth = mammothModule.default;
      
      const arrayBuffer = await file.arrayBuffer();
      
      const result = await mammoth.extractRawText({ arrayBuffer });
      console.log('DOCX text extraction completed:', result.value.length, 'characters');
      
      if (result.messages && result.messages.length > 0) {
        console.warn('DOCX extraction warnings:', result.messages);
      }
      
      return result.value;
    } catch (error) {
      console.error('DOCX extraction error:', error);
      throw new Error(`Failed to extract text from Word document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const extractTextFromFile = async (file: File): Promise<string> => {
    try {
      console.log('Extracting text from file:', file.name, file.type);
      
      let text = '';
      
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        text = await extractTextFromPDF(file);
      } else if (
        file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.name.toLowerCase().endsWith('.docx')
      ) {
        text = await extractTextFromDOCX(file);
      } else if (
        file.type === 'application/msword' ||
        file.name.toLowerCase().endsWith('.doc')
      ) {
        // For .doc files, we'll try to extract basic text
        text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const text = e.target?.result as string || '';
            resolve(text);
          };
          reader.onerror = () => reject(new Error('Failed to read .doc file'));
          reader.readAsText(file);
        });
      } else {
        // Plain text files
        text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = () => reject(new Error('Failed to read text file'));
          reader.readAsText(file);
        });
      }

      // Validate extracted text
      if (!text || text.trim().length < 10) {
        throw new Error('Extracted text is too short or empty. The file might be corrupted or contain only images.');
      }

      setExtractedText(text);
      return text;
    } catch (error) {
      console.error('Text extraction error:', error);
      throw new Error(`Failed to extract text from file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const simulateProgress = (): Promise<void> => {
    return new Promise((resolve) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress >= 90) {
          progress = 90;
          clearInterval(interval);
          resolve();
        }
        setUploadProgress(Math.min(progress, 90));
      }, 200);
    });
  };

  const handleUpload = async (): Promise<void> => {
    if (!selectedFile || !user) return;

    setUploading(true);
    setParsing(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      await simulateProgress();

      // Extract text from resume using proper parsing
      console.log('Starting text extraction...');
      const textContent = await extractTextFromFile(selectedFile);
      console.log('Text extraction completed. Length:', textContent.length);

      // Update progress before AI parsing
      setUploadProgress(95);

      // Parse resume with Gemini AI
      console.log('Starting AI parsing...');
      const parsedData = await parseResumeWithGemini(textContent, selectedFile.name);
      console.log('AI parsing completed:', parsedData);

      // Save to Firebase
      const candidateDoc: CandidateDocument = {
        hrId: user.uid,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        fileType: selectedFile.type,
        uploadedAt: new Date(),
        parsed: true,
        parsedData: parsedData,
        rawText: textContent.substring(0, 5000),
        name: parsedData.name || 'Unknown',
        email: parsedData.email || '',
        phone: parsedData.phone || '',
        skills: parsedData.skills || [],
        experience: parsedData.experience || 0,
        education: parsedData.education || [],
        summary: parsedData.summary || '',
        matchedJDs: [],
        status: 'new',
      };

      await addDoc(collection(db, 'candidates'), candidateDoc);

      setUploadProgress(100);

      toast.success('Resume uploaded and parsed successfully! 🎉');
      
      // Reset form
      setTimeout(() => {
        setSelectedFile(null);
        setUploadProgress(0);
        setExtractedText('');
        onUploadSuccess?.();
      }, 1000);

    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to upload resume');
      setUploadProgress(0);
    }

    setUploading(false);
    setParsing(false);
  };

  const removeFile = (): void => {
    setSelectedFile(null);
    setExtractedText('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getFileIcon = (file: File): string => {
    if (file.type === 'application/pdf') return '📄';
    if (file.type.includes('word')) return '📝';
    return '📋';
  };

  const getFileTypeColor = (file: File): string => {
    if (file.type === 'application/pdf') return '#FF6B6B';
    if (file.type.includes('word')) return '#4DABF7';
    return '#51CF66';
  };

  return (
    <div className="min-h-screen bg-[#111113] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Upload Section */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden relative">
                {/* Decorative elements */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-500/10 rounded-full"></div>
                <div className="absolute -bottom-20 -left-20 w-32 h-32 bg-purple-700/10 rounded-full"></div>
                
                <div className="p-8 relative">
                  <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                    Upload Candidate Resume
                  </h1>
                  
                  <p className="text-gray-400 text-lg mb-8">
                    Upload PDF or Word documents. Our advanced AI will extract and analyze key information automatically.
                  </p>

                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleInputChange}
                  />

                  {!selectedFile ? (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div
                        className={`border-3 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 relative overflow-hidden ${
                          dragOver 
                            ? 'border-purple-500/60 bg-purple-500/5' 
                            : 'border-purple-500/30 bg-purple-500/2'
                        }`}
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                      >
                        {/* Top gradient border */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-600 to-purple-400"></div>
                        
                        <motion.div
                          animate={{ y: [0, -10, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="mb-8"
                        >
                          <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                          </div>
                        </motion.div>
                        
                        <h2 className="text-2xl font-semibold text-white mb-2">
                          {dragOver ? 'Drop your resume here' : 'Drag & drop your resume'}
                        </h2>
                        
                        <p className="text-gray-400 mb-6 text-lg">
                          or click to browse files
                        </p>
                        
                        <div className="inline-flex items-center px-4 py-2 rounded-full border border-purple-500/30 text-purple-300 bg-purple-500/10 text-sm">
                          Supports PDF, DOC, DOCX, TXT (Max 10MB)
                        </div>

                        {/* Floating icons */}
                        <div className="absolute top-6 left-6 opacity-10">
                          <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="absolute bottom-6 right-6 opacity-10">
                          <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      <div 
                        className="border-2 border-gray-700 rounded-2xl p-8 bg-gradient-to-br from-purple-500/5 to-purple-500/2 backdrop-blur-sm shadow-xl"
                        style={{ borderColor: `${getFileTypeColor(selectedFile)}30` }}
                      >
                        {/* File Header */}
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-6">
                            <div 
                              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
                              style={{ 
                                background: `linear-gradient(135deg, ${getFileTypeColor(selectedFile)} 0%, ${getFileTypeColor(selectedFile)}70 100%)` 
                              }}
                            >
                              {getFileIcon(selectedFile)}
                            </div>
                            <div>
                              <h3 className="text-xl font-semibold text-white">
                                {selectedFile.name}
                              </h3>
                              <p className="text-gray-400">
                                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {selectedFile.type || 'Unknown type'}
                              </p>
                              {extractedText && (
                                <p className="text-green-400 text-sm mt-1">
                                  ✓ Text extracted successfully ({extractedText.length} characters)
                                </p>
                              )}
                            </div>
                          </div>
                          <button 
                            onClick={removeFile}
                            className="p-3 bg-red-500/10 hover:bg-red-500/20 rounded-xl transition-colors group"
                            title="Remove file"
                          >
                            <svg className="w-6 h-6 text-red-400 group-hover:text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>

                        {/* Progress Section */}
                        <AnimatePresence>
                          {(uploadProgress > 0 || parsing) && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mb-6"
                            >
                              <div className="mb-4">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-gray-300 font-medium">
                                    {parsing ? 'AI Parsing in Progress...' : 'Uploading...'}
                                  </span>
                                  <span className="text-gray-400">
                                    {uploadProgress}%
                                  </span>
                                </div>
                                <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
                                  <div 
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{ 
                                      width: `${uploadProgress}%`,
                                      background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)'
                                    }}
                                  ></div>
                                </div>
                              </div>

                              {/* Parsing Status */}
                              {parsing && (
                                <div className="flex items-center gap-3 mb-4">
                                  <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                                  <span className="text-gray-400 text-sm">
                                    Analyzing resume with AI...
                                  </span>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Upload Button */}
                        <button
                          onClick={handleUpload}
                          disabled={uploading}
                          className="w-full bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl py-4 px-6 font-semibold text-lg shadow-2xl hover:shadow-purple-500/25 hover:scale-105 transform transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3 border border-purple-500/30"
                        >
                          {uploading ? (
                            <>
                              {parsing ? (
                                <>
                                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                  AI Processing...
                                </>
                              ) : (
                                `Uploading... ${uploadProgress}%`
                              )}
                            </>
                          ) : (
                            <>
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                              </svg>
                              Upload & Analyze Resume
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* How It Works Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl p-6 shadow-2xl">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-purple-400 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  How It Works
                </h2>
                
                <div className="space-y-6">
                  {[
                    { 
                      step: 1, 
                      title: 'Upload Resume', 
                      desc: 'Drag & drop or click to upload candidate resume', 
                      icon: '📤',
                      color: 'from-purple-600 to-purple-400'
                    },
                    { 
                      step: 2, 
                      title: 'AI Text Extraction', 
                      desc: 'Advanced parsing extracts text from PDF/DOCX files', 
                      icon: '📄',
                      color: 'from-green-500 to-green-400'
                    },
                    { 
                      step: 3, 
                      title: 'Smart Analysis', 
                      desc: 'Gemini AI analyzes skills, experience & education', 
                      icon: '🧠',
                      color: 'from-yellow-500 to-yellow-400'
                    },
                    { 
                      step: 4, 
                      title: 'Instant Matching', 
                      desc: 'Automatically matches with relevant job descriptions', 
                      icon: '⚡',
                      color: 'from-red-500 to-red-400'
                    },
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-4">
                      <div className={`w-10 h-10 bg-gradient-to-r ${item.color} rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                        {item.step}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{item.icon}</span>
                          <h3 className="font-semibold text-white">{item.title}</h3>
                        </div>
                        <p className="text-gray-400 text-sm leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Features Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <div className="bg-[#1A1A1D] border border-gray-800 rounded-2xl p-6 shadow-2xl">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-400 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  AI-Powered Features
                </h2>

                <div className="mb-4">
                  <p className="text-gray-400 text-sm mb-4">
                    Our advanced AI extracts and analyzes:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Personal Info', 'Skills & Technologies', 'Work Experience', 
                      'Education', 'Certifications', 'Projects', 'Achievements',
                      'Contact Info', 'Summary', 'Languages'
                    ].map((feature) => (
                      <span
                        key={feature}
                        className="inline-flex items-center px-3 py-1.5 rounded-full text-xs border border-purple-500/30 text-purple-300 bg-purple-500/10"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Pro Tip */}
                <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-blue-300 text-sm font-medium mb-1">Pro Tip</p>
                      <p className="text-blue-400/80 text-sm">
                        For best results, ensure resumes are text-based (not scanned images) and clearly formatted.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}