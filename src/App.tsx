import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import { Camera, Download, Trash2, RefreshCw, CameraOff, Frame as FrameIcon, Filter as FilterIcon, X, Upload, ArrowRight, FlipHorizontal, RotateCcw, Video, VideoOff, Play, Smartphone, Monitor } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { cn } from './lib/utils';
import { FILTERS, FRAMES, type Filter, type Frame } from './constants';
import { CatFollower } from './components/CatFollower';

export default function App() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<Filter>(FILTERS[0]);
  const [selectedFrame, setSelectedFrame] = useState<Frame>(FRAMES.find(f => f.id === 'cntrl-m') || FRAMES[0]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [isBoothActive, setIsBoothActive] = useState(false);
  const [currentStrip, setCurrentStrip] = useState<string[]>([]);
  const [isFalling, setIsFalling] = useState(false);
  const [flash, setFlash] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isMirrored, setIsMirrored] = useState(true);
  const [boothMode, setBoothMode] = useState<'photo' | 'video'>('photo');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [isPreviewPortrait, setIsPreviewPortrait] = useState(false);
  const [bloodStains, setBloodStains] = useState<{ x: number, y: number, size: number }[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const watermarkRef = useRef<HTMLImageElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = '/logo.svg';
    img.onload = () => {
      logoRef.current = img;
    };

    const wImg = new Image();
    wImg.src = '/watermark.svg';
    wImg.onload = () => {
      watermarkRef.current = wImg;
    };
  }, []);

  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsPreviewPortrait(true);
    }
  }, []);

  // Initialize camera
  const startCamera = useCallback(async (mode?: 'user' | 'environment') => {
    const targetMode = mode || facingMode;
    
    // Stop existing stream if any
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: targetMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      setStream(mediaStream);
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraError(null);
    } catch (err) {
      console.error("Error accessing camera:", err);
      setCameraError("Camera access denied. Please check permissions.");
    }
  }, [facingMode]);

  const toggleFacingMode = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    startCamera(newMode);
    // Auto-mirror for front camera, disable for back
    setIsMirrored(newMode === 'user');
  };

  useEffect(() => {
    if (bloodStains.length > 0) {
      const timer = setTimeout(() => {
        setBloodStains([]);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [bloodStains]);

  useEffect(() => {
    if (isBoothActive) {
      startCamera();
    } else {
      setBloodStains([]);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        setStream(null);
      }
    }
    
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [isBoothActive, startCamera]);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.filter = selectedFilter.css;
    
    if (isMirrored) {
      context.save();
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      context.restore();
    } else {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    // Draw Frame on Canvas
    if (selectedFrame.id !== 'none') {
      context.filter = 'none';
      if (selectedFrame.id === 'minimal') {
        context.strokeStyle = 'white';
        context.lineWidth = 40;
        context.strokeRect(0, 0, canvas.width, canvas.height);
      } else if (selectedFrame.id === 'polaroid') {
        context.fillStyle = 'white';
        const border = 60;
        const bottomBorder = 180;
        context.fillRect(0, 0, canvas.width, border);
        context.fillRect(0, 0, border, canvas.height);
        context.fillRect(canvas.width - border, 0, border, canvas.height);
        context.fillRect(0, canvas.height - bottomBorder, canvas.width, bottomBorder);
      } else if (selectedFrame.id === 'neon') {
        context.strokeStyle = '#00FF00';
        context.lineWidth = 20;
        context.shadowBlur = 20;
        context.shadowColor = '#00FF00';
        context.strokeRect(0, 0, canvas.width, canvas.height);
        context.shadowBlur = 0;
      } else if (selectedFrame.id === 'thick-black') {
        context.strokeStyle = 'black';
        context.lineWidth = 80;
        context.strokeRect(0, 0, canvas.width, canvas.height);
      } else if (selectedFrame.id === 'brutal') {
        context.strokeStyle = 'white';
        context.lineWidth = 20;
        context.strokeRect(0, 0, canvas.width, canvas.height);
        context.strokeStyle = 'black';
        context.lineWidth = 10;
        context.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
      } else if (selectedFrame.id === 'cntrl-m') {
        // Draw CNtrl M Watermark
        const logoSize = 120;
        const padding = 40;
        
        if (logoRef.current) {
          context.drawImage(logoRef.current, canvas.width - logoSize - padding, canvas.height - logoSize - padding, logoSize, logoSize);
        } else {
          // Fallback if image is not loaded
          context.fillStyle = '#FFFF00'; 
          context.font = 'bold 32px "Architects Daughter"';
          context.textAlign = 'right';
          context.fillText('CNtrl M', canvas.width - padding, canvas.height - padding);
        }
      }
    }

    const photoData = canvas.toDataURL('image/png');
    setCapturedPhotos(prev => [photoData, ...prev]);
    
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#2D3436', '#FFFFFF']
    });
  };

  const triggerDeath = () => {
    setIsFalling(true);
    
    // Add blood stains (splatter effect)
    const newStains = Array.from({ length: 5 }).map(() => ({
      x: Math.random() * 80 + 10,
      y: Math.random() * 80 + 10,
      size: Math.random() * 60 + 30
    }));
    setBloodStains(prev => [...prev, ...newStains].slice(-25));

    // Reset falling after animation so a "new" mosquito appears
    setTimeout(() => {
      setIsFalling(false);
    }, 1500);
  };

  const startRecording = async () => {
    if (!videoRef.current || !canvasRef.current || !streamRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    setIsRecording(true);
    triggerDeath();

    setRecordingTime(0);
    chunksRef.current = [];

    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Create a stream from the canvas
    const canvasStream = canvas.captureStream(30); // 30 FPS
    
    // Add audio track from original stream if available
    const audioTrack = streamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      canvasStream.addTrack(audioTrack);
    }

    const mediaRecorder = new MediaRecorder(canvasStream, {
      mimeType: 'video/webm;codecs=vp9'
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setRecordedVideo(url);
      setIsRecording(false);
      
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ['#FF0000', '#000000']
      });
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();

    // Start drawing loop
    const drawFrame = () => {
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;

      context.filter = selectedFilter.css;
      
      if (isMirrored) {
        context.save();
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        context.restore();
      } else {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
      }

      // Apply frame
      if (selectedFrame.id !== 'none') {
        context.filter = 'none';
        if (selectedFrame.id === 'minimal') {
          context.strokeStyle = 'white';
          context.lineWidth = 40;
          context.strokeRect(0, 0, canvas.width, canvas.height);
        } else if (selectedFrame.id === 'polaroid') {
          context.fillStyle = 'white';
          const border = 60;
          const bottomBorder = 180;
          context.fillRect(0, 0, canvas.width, border);
          context.fillRect(0, 0, border, canvas.height);
          context.fillRect(canvas.width - border, 0, border, canvas.height);
          context.fillRect(0, canvas.height - bottomBorder, canvas.width, bottomBorder);
        } else if (selectedFrame.id === 'neon') {
          context.strokeStyle = '#00FF00';
          context.lineWidth = 20;
          context.strokeRect(0, 0, canvas.width, canvas.height);
        } else if (selectedFrame.id === 'thick-black') {
          context.strokeStyle = 'black';
          context.lineWidth = 80;
          context.strokeRect(0, 0, canvas.width, canvas.height);
        } else if (selectedFrame.id === 'brutal') {
          context.strokeStyle = 'white';
          context.lineWidth = 20;
          context.strokeRect(0, 0, canvas.width, canvas.height);
          context.strokeStyle = 'black';
          context.lineWidth = 10;
          context.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
        } else if (selectedFrame.id === 'cntrl-m') {
          const logoSize = 120;
          const padding = 40;
          if (logoRef.current) {
            context.drawImage(logoRef.current, canvas.width - logoSize - padding, canvas.height - logoSize - padding, logoSize, logoSize);
          }
        }
      }

      requestAnimationFrame(drawFrame);
    };

    drawFrame();

    // Timer
    recordingIntervalRef.current = window.setInterval(() => {
      setRecordingTime(prev => {
        if (prev >= 15) {
          stopRecording();
          return 15;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
    setIsRecording(false);
    triggerDeath();
  };

  const captureSingleFrame = (): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.filter = selectedFilter.css;
    
    if (isMirrored) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    if (isMirrored) {
      context.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Apply frame if needed
    if (selectedFrame.id !== 'none') {
      context.filter = 'none';
      // ... reuse frame logic or just draw a simple border for individual frames in strip
      context.strokeStyle = 'black';
      context.lineWidth = 10;
      context.strokeRect(0, 0, canvas.width, canvas.height);
    }

    return canvas.toDataURL('image/png');
  };

  const combineToStrip = async (photos: string[]): Promise<string> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const img = new Image();
    await new Promise(resolve => {
      img.onload = resolve;
      img.src = photos[0];
    });

    const w = img.width;
    const h = img.height;
    const padding = 20;
    const stripW = w + padding * 2;
    const stripH = (h * photos.length) + (padding * (photos.length + 1)) + 150; // extra space at bottom

    canvas.width = stripW;
    canvas.height = stripH;

    // Background
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, stripW, stripH);

    for (let i = 0; i < photos.length; i++) {
      const pImg = new Image();
      await new Promise(resolve => {
        pImg.onload = resolve;
        pImg.src = photos[i];
      });
      ctx.drawImage(pImg, padding, padding + i * (h + padding), w, h);
    }

    // Add logo or watermark at bottom
    if (selectedFrame.id === 'cntrl-m' && watermarkRef.current) {
      const wSize = 120;
      ctx.drawImage(watermarkRef.current, (stripW - wSize) / 2, stripH - wSize - 10, wSize, wSize);
    } else if (logoRef.current) {
      const logoSize = 80;
      ctx.drawImage(logoRef.current, (stripW - logoSize) / 2, stripH - logoSize - 10, logoSize, logoSize);
    }

    return canvas.toDataURL('image/png');
  };

  const startStripCapture = async () => {
    if (isCapturing) return;
    setIsCapturing(true);
    triggerDeath();

    const photos: string[] = [];
    for (let i = 0; i < 4; i++) {
      setCountdown(3);
      await new Promise(resolve => {
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev === 1) {
              clearInterval(timer);
              setTimeout(resolve, 1000);
              return null;
            }
            return prev ? prev - 1 : null;
          });
        }, 1000);
      });
      
      const photo = captureSingleFrame();
      if (photo) {
        setFlash(true);
        setTimeout(() => setFlash(false), 100);
        photos.push(photo);
        setCurrentStrip([...photos]);
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    const strip = await combineToStrip(photos);
    setCapturedPhotos(prev => [strip, ...prev]);
    setCurrentStrip([]);
    setIsCapturing(false);
    setIsFalling(false);
    
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 }
    });
  };

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCapturedPhotos(prev => [event.target?.result as string, ...prev]);
          setShowGallery(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const startCountdown = () => {
    if (isCapturing) return;
    setIsCapturing(true);
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      capturePhoto();
      setCountdown(null);
      setIsCapturing(false);
    }
  }, [countdown]);

  const downloadPhoto = (dataUrl: string, index: number) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `cntrl-m-photo-${index}.png`;
    link.click();
  };

  const deletePhoto = (index: number) => {
    setCapturedPhotos(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-ink font-sketch">
      {/* Cat Follower for Home Page */}
      {!isBoothActive && !showGallery && <CatFollower />}

      {/* Header */}
      <header className="p-8 flex justify-between items-center">
        <div className="flex flex-col">
          <h1 className="text-4xl tracking-tighter uppercase border-b-2 border-brand-ink inline-block">CNtrl M</h1>
          <span className="text-xs font-mono uppercase tracking-widest mt-1">Digital Photobooth</span>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShowGallery(!showGallery)}
            className="brutal-button"
          >
            Gallery ({capturedPhotos.length})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <AnimatePresence mode="wait">
          {!isBoothActive ? (
            /* Landing View - Inspired by Reference 1 */
            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="relative w-full max-w-2xl aspect-[4/3] flex flex-col items-center justify-center"
            >
              {/* Booth Illustration Feel */}
              <div className="absolute inset-0 border-4 border-brand-ink sketch-border -z-10" />
              <div className="mb-12 text-center">
                <div className="text-6xl uppercase mb-4 tracking-widest border-2 border-brand-ink px-8 py-4 inline-block sketch-border">
                  PHOTOBOOTH
                </div>
              </div>
              
              <div className="flex flex-col gap-6 items-center">
                <button 
                  onClick={() => setIsBoothActive(true)}
                  className="w-64 h-24 border-2 border-brand-ink sketch-border flex items-center justify-center gap-4 text-2xl hover:bg-brand-accent hover:text-brand-bg transition-all group"
                >
                  enter <ArrowRight className="group-hover:translate-x-2 transition-transform" />
                </button>
                
                <div className="flex gap-8 mt-12 text-sm uppercase tracking-widest opacity-60">
                  <span>Privacy Policy</span>
                  <span>FAQ</span>
                  <span>About Me</span>
                </div>
              </div>
              
              {/* Small Featured Strips Hint */}
              <div className="absolute left-12 top-1/2 -translate-y-1/2 hidden md:block">
                <div className="w-24 h-32 border-2 border-brand-ink sketch-border p-1 rotate-[-5deg]">
                  <div className="grid grid-cols-2 gap-1 h-full">
                    <div className="bg-brand-accent/10" />
                    <div className="bg-brand-accent/20" />
                    <div className="bg-brand-accent/30" />
                    <div className="bg-brand-accent/10" />
                  </div>
                </div>
                <div className="text-[10px] mt-2 text-center">featured strips</div>
              </div>
            </motion.div>
          ) : (
            /* Active Booth View - Inspired by Reference 2 & 3 */
            <motion.div 
              key="booth"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="w-full max-w-5xl flex flex-col lg:flex-row gap-8 items-start"
            >
              {/* Left: Camera & Main Controls */}
              <div className="flex-1 flex flex-col items-center gap-8 w-full">
                <div className={cn(
                  "relative w-full bg-white sketch-border overflow-hidden border-4 border-brand-ink group transition-all duration-500",
                  isPreviewPortrait ? "aspect-[3/4] max-w-md mx-auto" : "aspect-video"
                )}>
                  {cameraError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <CameraOff className="w-16 h-16 mb-4" />
                      <p className="mb-6">{cameraError}</p>
                      <button onClick={startCamera} className="brutal-button">Try Again</button>
                    </div>
                  ) : (
                    <>
                      <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted
                        className={cn(
                          "w-full h-full object-cover transition-all duration-300",
                          selectedFilter.css !== 'none' && "filter",
                          isMirrored && "-scale-x-100"
                        )}
                        style={{ filter: selectedFilter.css }}
                      />
                      
                      {/* Flash Effect */}
                      <AnimatePresence>
                        {flash && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-white z-[70]"
                          />
                        )}
                      </AnimatePresence>
                      
                      {/* Frame Overlay */}
                      <div className={cn(
                        "absolute inset-0 pointer-events-none transition-all duration-300",
                        selectedFrame.className
                      )} />

                      {/* Countdown Overlay */}
                      <AnimatePresence>
                        {countdown !== null && (
                          <motion.div 
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 2, opacity: 0 }}
                            className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none"
                          >
                            <span className="text-[12rem] font-bold text-brand-ink drop-shadow-lg">
                              {countdown === 0 ? "SMILE!" : countdown}
                            </span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Video Recording Overlay */}
                      <AnimatePresence>
                        {isRecording && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute top-4 left-4 z-50 flex items-center gap-2 bg-red-500 text-white px-3 py-1 sketch-border border-2 border-brand-ink font-bold text-xs uppercase tracking-widest"
                          >
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                            REC {recordingTime}s / 15s
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Video Preview Modal */}
                      <AnimatePresence>
                        {recordedVideo && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-[100] bg-brand-bg/95 flex items-center justify-center p-8"
                          >
                            <div className="w-full max-w-2xl flex flex-col gap-4">
                              <div className={cn(
                                "relative bg-white sketch-border border-4 border-brand-ink overflow-hidden transition-all duration-500",
                                isPreviewPortrait ? "aspect-[3/4] max-w-sm mx-auto" : "aspect-video"
                              )}>
                                <video 
                                  src={recordedVideo} 
                                  controls 
                                  autoPlay 
                                  className="w-full h-full object-cover"
                                />
                                <button 
                                  onClick={() => setRecordedVideo(null)}
                                  className="absolute top-4 right-4 p-2 bg-white border-2 border-brand-ink sketch-border hover:bg-brand-accent transition-all"
                                >
                                  <X className="w-6 h-6" />
                                </button>
                              </div>
                              <div className="flex gap-4">
                                <a 
                                  href={recordedVideo} 
                                  download="booth-video.webm"
                                  className="flex-1 brutal-button flex items-center justify-center gap-2"
                                >
                                  Download Video <Download className="w-5 h-5" />
                                </a>
                                <button 
                                  onClick={() => setRecordedVideo(null)}
                                  className="flex-1 brutal-button bg-white text-brand-ink flex items-center justify-center gap-2"
                                >
                                  Close
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Blood Stains Overlay */}
                      <div className="absolute inset-0 pointer-events-none z-[80] overflow-hidden">
                        {bloodStains.map((stain, i) => (
                          <motion.div
                            key={i}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: [0, 0.6, 0.6, 0] }}
                            transition={{ duration: 4, times: [0, 0.1, 0.8, 1] }}
                            className="absolute bg-red-600 rounded-full blur-xl"
                            style={{
                              left: `${stain.x}%`,
                              top: `${stain.y}%`,
                              width: stain.size,
                              height: stain.size,
                            }}
                          />
                        ))}
                      </div>

                      {/* Camera Controls Overlay */}
                      {!isCapturing && !countdown && (
                        <div className="absolute top-4 right-4 flex flex-col gap-2 z-50">
                          <button 
                            onClick={() => setIsMirrored(!isMirrored)}
                            className={cn(
                              "p-2 bg-white/80 backdrop-blur-sm border-2 border-brand-ink sketch-border hover:bg-brand-accent transition-all",
                              isMirrored && "bg-brand-accent"
                            )}
                            title="Mirror Camera"
                          >
                            <FlipHorizontal className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => setIsPreviewPortrait(!isPreviewPortrait)}
                            className={cn(
                              "p-2 bg-white/80 backdrop-blur-sm border-2 border-brand-ink sketch-border hover:bg-brand-accent transition-all",
                              isPreviewPortrait && "bg-brand-accent"
                            )}
                            title={isPreviewPortrait ? "Switch to Landscape" : "Switch to Portrait"}
                          >
                            {isPreviewPortrait ? <Monitor className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                          </button>
                          <button 
                            onClick={toggleFacingMode}
                            className="p-2 bg-white/80 backdrop-blur-sm border-2 border-brand-ink sketch-border hover:bg-brand-accent transition-all"
                            title="Switch Camera"
                          >
                            <RotateCcw className="w-5 h-5" />
                          </button>
                        </div>
                      )}

                      {/* Upload Button Overlay */}
                      {!isCapturing && !countdown && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-48 py-3 bg-white border-2 border-brand-ink sketch-border hover:bg-brand-accent hover:text-brand-bg transition-all flex items-center justify-center gap-2"
                          >
                            upload photo <Upload className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Progress Indicators for Strip */}
                {isCapturing && (
                  <div className="absolute left-8 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-[60]">
                    {[0, 1, 2, 3].map(i => (
                      <div 
                        key={i}
                        className={cn(
                          "w-12 h-16 border-2 border-brand-ink sketch-border transition-all duration-500 overflow-hidden bg-white",
                          currentStrip[i] ? "opacity-100 scale-110" : "opacity-20"
                        )}
                      >
                        {currentStrip[i] && <img src={currentStrip[i]} className="w-full h-full object-cover" />}
                      </div>
                    ))}
                    <div className="text-[10px] uppercase tracking-widest font-bold bg-brand-accent text-brand-bg px-2 py-1">
                      {currentStrip.length}/4
                    </div>
                  </div>
                )}

                {/* Bottom Controls - Inspired by Reference 2 */}
                <div className="w-full flex flex-col items-center gap-6">
                  <div className="flex items-center gap-12">
                    {/* Toggle Style Filter Selector */}
                    <div className="flex items-center gap-4 text-sm uppercase tracking-widest">
                      <span className={cn(selectedFilter.id === 'grayscale' ? "font-bold" : "opacity-40")}>b&w</span>
                      <button 
                        onClick={() => setSelectedFilter(selectedFilter.id === 'grayscale' ? FILTERS[0] : FILTERS[1])}
                        className="w-12 h-6 border-2 border-brand-ink rounded-full relative p-1"
                      >
                        <motion.div 
                          animate={{ x: selectedFilter.id === 'grayscale' ? 0 : 24 }}
                          className="w-4 h-4 bg-brand-ink rounded-full"
                        />
                      </button>
                      <span className={cn(selectedFilter.id !== 'grayscale' ? "font-bold" : "opacity-40")}>color</span>
                    </div>

                    {/* Capture Button - Mosquito Illustration */}
                    <div className="relative flex flex-col items-center gap-4">
                      {/* Mode Switcher */}
                      <div className="flex bg-white border-2 border-brand-ink sketch-border p-1 gap-1">
                        <button 
                          onClick={() => setBoothMode('photo')}
                          className={cn(
                            "px-3 py-1 text-[10px] uppercase tracking-widest font-bold transition-all",
                            boothMode === 'photo' ? "bg-brand-ink text-white" : "hover:bg-brand-bg"
                          )}
                        >
                          Photo
                        </button>
                        <button 
                          onClick={() => setBoothMode('video')}
                          className={cn(
                            "px-3 py-1 text-[10px] uppercase tracking-widest font-bold transition-all",
                            boothMode === 'video' ? "bg-brand-ink text-white" : "hover:bg-brand-bg"
                          )}
                        >
                          Video
                        </button>
                      </div>

                      <motion.button
                        key={isFalling ? 'dead' : 'alive'}
                        initial={isFalling ? {} : { y: -100, opacity: 0 }}
                        onClick={boothMode === 'photo' ? startStripCapture : (isRecording ? stopRecording : startRecording)}
                        disabled={isCapturing && !isRecording}
                        whileHover={!isCapturing && !isRecording && !isFalling ? { 
                          scale: [1, 1.1, 1],
                          transition: { repeat: Infinity, duration: 0.8 } 
                        } : {}}
                        animate={isFalling ? {
                          y: [0, -20, 500],
                          rotate: [0, 10, 180],
                          opacity: [1, 1, 0]
                        } : (isRecording ? {
                          y: 0,
                          opacity: 1,
                          scale: [1, 1.05, 1],
                        } : {
                          opacity: 1,
                          y: [0, -5, 0],
                          rotate: [0, -2, 2, 0]
                        })}
                        transition={isFalling ? {
                          duration: 1.5,
                          ease: "easeIn"
                        } : (isRecording ? {
                          y: { duration: 0.5 },
                          opacity: { duration: 0.5 },
                          scale: { repeat: Infinity, duration: 0.5 }
                        } : {
                          y: { repeat: Infinity, duration: 2 },
                          rotate: { repeat: Infinity, duration: 2 },
                          opacity: { duration: 0.5 }
                        })}
                        className={cn(
                          "relative w-24 h-24 flex items-center justify-center transition-all",
                          isCapturing && !isRecording ? "cursor-not-allowed" : "cursor-pointer"
                        )}
                      >
                        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
                          {/* Mosquito Design */}
                          {/* Proboscis (Needle) */}
                          <motion.path 
                            animate={isFalling ? { d: "M50 30 L45 15" } : { d: "M50 30 L50 10" }}
                            stroke="black" strokeWidth="2" 
                          />
                          
                          {/* Body */}
                          <motion.ellipse 
                            animate={isFalling ? { ry: 15, rx: 12 } : { ry: 20, rx: 10 }}
                            cx="50" cy="50" fill={isFalling ? "#111" : (isRecording ? "#FF0000" : "#333")} 
                          />
                          
                          {/* Wings */}
                          <motion.path 
                            animate={isFalling ? { rotate: 0 } : (isRecording ? { rotate: [0, -20, 0] } : {})}
                            transition={isRecording ? { repeat: Infinity, duration: 0.1 } : {}}
                            d="M40 50 C20 30 10 40 15 55 C20 70 40 60 40 50 Z" 
                            fill="white" fillOpacity={isFalling ? "0.1" : "0.4"} stroke="black" strokeWidth="1" 
                          />
                          <motion.path 
                            animate={isFalling ? { rotate: 0 } : (isRecording ? { rotate: [0, 20, 0] } : {})}
                            transition={isRecording ? { repeat: Infinity, duration: 0.1 } : {}}
                            d="M60 50 C80 30 90 40 85 55 C80 70 60 60 60 50 Z" 
                            fill="white" fillOpacity={isFalling ? "0.1" : "0.4"} stroke="black" strokeWidth="1" 
                          />
                          
                          {/* Legs */}
                          <motion.path 
                            animate={isFalling ? { d: "M42 45 L38 40" } : { d: "M42 45 L30 35" }}
                            stroke="black" strokeWidth="1.5" 
                          />
                          <motion.path 
                            animate={isFalling ? { d: "M58 45 L62 40" } : { d: "M58 45 L70 35" }}
                            stroke="black" strokeWidth="1.5" 
                          />
                          <motion.path 
                            animate={isFalling ? { d: "M40 55 L38 60" } : { d: "M40 55 L25 65" }}
                            stroke="black" strokeWidth="1.5" 
                          />
                          <motion.path 
                            animate={isFalling ? { d: "M60 55 L62 60" } : { d: "M60 55 L75 65" }}
                            stroke="black" strokeWidth="1.5" 
                          />
                          
                          {/* Eyes */}
                          {isFalling ? (
                            <>
                              <path d="M44 33 L48 37 M48 33 L44 37" stroke="red" strokeWidth="1" />
                              <path d="M52 33 L56 37 M56 33 L52 37" stroke="red" strokeWidth="1" />
                            </>
                          ) : (
                            <>
                              <circle cx="46" cy="35" r="2" fill="red" />
                              <circle cx="54" cy="35" r="2" fill="red" />
                            </>
                          )}
                        </svg>
                        
                        {isRecording && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-16 h-16 border-4 border-red-500 rounded-full animate-ping opacity-20" />
                          </div>
                        )}

                        <span className="absolute -bottom-4 text-[10px] uppercase tracking-widest font-bold whitespace-nowrap">
                          {boothMode === 'photo' ? 'Take Strip' : (isRecording ? `Stop (${15 - recordingTime}s)` : 'Record Video')}
                        </span>
                      </motion.button>
                    </div>
                  </div>

                  {/* Step-by-step Instructions Box */}
                  <div className="w-full grid grid-cols-3 border-4 border-brand-ink sketch-border divide-x-4 divide-brand-ink text-[10px] uppercase tracking-tighter leading-tight">
                    <div className="p-4 flex flex-col gap-2">
                      <span className="text-xl font-bold">1</span>
                      <p>Choose b&w or color filters with the toggle switch</p>
                    </div>
                    <div className="p-4 flex flex-col gap-2">
                      <span className="text-xl font-bold">2</span>
                      <p>Choose a frame using the controls on the right</p>
                    </div>
                    <div className="p-4 flex flex-col gap-2">
                      <span className="text-xl font-bold">3</span>
                      <p>Press the button to take photo and wait for print</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Detailed Controls */}
              <div className="w-full lg:w-64 flex flex-col gap-8">
                {/* Frame Selector */}
                <section>
                  <h2 className="text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                    <FrameIcon className="w-3 h-3" /> select frame
                  </h2>
                  <div className="grid grid-cols-1 gap-2">
                    {FRAMES.map(frame => (
                      <motion.button
                        key={frame.id}
                        whileHover={{ scale: 1.02, x: 4 }}
                        whileTap={{ scale: 0.98 }}
                        animate={selectedFrame.id === frame.id ? {
                          scale: [1, 1.02, 1],
                          boxShadow: [
                            "4px 4px 0px 0px rgba(0,0,0,1)",
                            "6px 6px 0px 0px rgba(0,0,0,1)",
                            "4px 4px 0px 0px rgba(0,0,0,1)"
                          ]
                        } : {
                          scale: 1,
                          boxShadow: "0px 0px 0px 0px rgba(0,0,0,0)"
                        }}
                        transition={selectedFrame.id === frame.id ? {
                          repeat: Infinity,
                          duration: 2,
                          ease: "easeInOut"
                        } : { duration: 0.2 }}
                        onClick={() => setSelectedFrame(frame)}
                        className={cn(
                          "p-3 text-sm text-left transition-all sketch-border border-2 relative overflow-hidden group",
                          selectedFrame.id === frame.id 
                            ? "bg-brand-accent text-brand-bg" 
                            : "bg-white hover:bg-brand-bg"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span>{frame.name}</span>
                          {selectedFrame.id === frame.id && (
                            <motion.div 
                              layoutId="activeFrame"
                              className="w-2 h-2 bg-brand-bg rounded-full"
                            />
                          )}
                        </div>
                        {/* Subtle glow effect on hover */}
                        <div className="absolute inset-0 bg-brand-accent/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                      </motion.button>
                    ))}
                  </div>
                </section>

                {/* Filter Selector (Advanced) */}
                <section>
                  <h2 className="text-xs uppercase tracking-widest mb-4 flex items-center gap-2">
                    <FilterIcon className="w-3 h-3" /> advanced filters
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {FILTERS.map(filter => (
                      <motion.button
                        key={filter.id}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedFilter(filter)}
                        className={cn(
                          "p-2 text-[10px] text-left transition-all sketch-border border-2",
                          selectedFilter.id === filter.id 
                            ? "bg-brand-accent text-brand-bg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" 
                            : "bg-white hover:bg-brand-bg"
                        )}
                      >
                        {filter.name}
                      </motion.button>
                    ))}
                  </div>
                </section>

                <button 
                  onClick={() => setIsBoothActive(false)}
                  className="mt-auto brutal-button opacity-60 hover:opacity-100"
                >
                  <X className="w-4 h-4" /> Exit Booth
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Gallery Modal - Masonry Layout */}
      <AnimatePresence>
        {showGallery && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-brand-bg flex flex-col"
          >
            <header className="p-8 flex justify-between items-center border-b-2 border-brand-ink">
              <h2 className="text-4xl uppercase tracking-tighter">Your Gallery</h2>
              <button onClick={() => setShowGallery(false)} className="brutal-button">
                <X className="w-6 h-6" /> Close
              </button>
            </header>
            
            <div className="flex-1 p-8 overflow-y-auto">
              {capturedPhotos.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-40">
                  <Camera className="w-16 h-16 mb-4" />
                  <p className="text-2xl uppercase tracking-widest">No photos yet</p>
                </div>
              ) : (
                <div className="masonry-grid">
                  {capturedPhotos.map((photo, i) => (
                    <motion.div 
                      key={i}
                      layout
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="masonry-item group relative"
                    >
                      <div className="relative sketch-border border-2 border-brand-ink overflow-hidden bg-white">
                        <img src={photo} alt="" className="w-full h-auto" />
                        {/* Overlay Controls */}
                        <div className="absolute inset-0 bg-brand-bg/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6">
                          <button 
                            onClick={() => downloadPhoto(photo, i)}
                            className="w-16 h-16 sketch-border border-2 border-brand-ink flex items-center justify-center hover:bg-brand-accent hover:text-brand-bg transition-all"
                            title="Download"
                          >
                            <Download className="w-8 h-8" />
                          </button>
                          <button 
                            onClick={() => deletePhoto(i)}
                            className="w-16 h-16 sketch-border border-2 border-brand-ink flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                            title="Delete"
                          >
                            <Trash2 className="w-8 h-8" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between text-xs uppercase tracking-widest opacity-60">
                        <span>Strip #{capturedPhotos.length - i}</span>
                        <span>{new Date().toLocaleTimeString()}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Inputs & Canvas */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleUpload} 
        accept="image/*" 
        className="hidden" 
      />
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Footer */}
      <footer className="p-4 flex justify-between items-center text-[10px] uppercase tracking-widest opacity-40">
        <div className="flex gap-4">
          <span>{stream ? "Booth Online" : "Booth Offline"}</span>
          <span>$0 = 4 pics</span>
        </div>
        <div>
          made by @visarchivess
        </div>
      </footer>
    </div>
  );
}
