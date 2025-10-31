import { useState, useRef } from 'react';
import { Upload, Video, Download, Loader2 } from 'lucide-react';

function App() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [processedVideoUrl, setProcessedVideoUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      setProcessedVideoUrl('');
    }
  };

  const applySepia = (imageData: ImageData): ImageData => {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      data[i] = Math.min(255, (r * 0.393) + (g * 0.769) + (b * 0.189));
      data[i + 1] = Math.min(255, (r * 0.349) + (g * 0.686) + (b * 0.168));
      data[i + 2] = Math.min(255, (r * 0.272) + (g * 0.534) + (b * 0.131));
    }
    return imageData;
  };

  const processVideo = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    setIsProcessing(true);
    setProgress(0);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const stream = canvas.captureStream(30);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 5000000
    });

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setProcessedVideoUrl(URL.createObjectURL(blob));
      setIsProcessing(false);
      setProgress(100);
    };

    video.currentTime = 0;
    await video.play();
    mediaRecorder.start();

    const processFrame = () => {
      if (video.paused || video.ended) {
        mediaRecorder.stop();
        return;
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const sepiaData = applySepia(imageData);
      ctx.putImageData(sepiaData, 0, 0);

      const progressPercent = (video.currentTime / video.duration) * 100;
      setProgress(Math.round(progressPercent));

      requestAnimationFrame(processFrame);
    };

    processFrame();
  };

  const downloadVideo = () => {
    if (!processedVideoUrl) return;
    const a = document.createElement('a');
    a.href = processedVideoUrl;
    a.download = 'video_sepia.webm';
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-600 rounded-full mb-4">
              <Video className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Filtro Sepia para Videos</h1>
            <p className="text-gray-600">Transforma tus videos con un efecto vintage sepia</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            {!videoUrl ? (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-12 cursor-pointer hover:border-amber-500 hover:bg-amber-50 transition-all">
                <Upload className="w-12 h-12 text-gray-400 mb-4" />
                <span className="text-lg font-medium text-gray-700 mb-2">Selecciona un video</span>
                <span className="text-sm text-gray-500">MP4, WebM, o cualquier formato de video</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Video Original</h3>
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      className="w-full rounded-lg shadow-md"
                      controls
                      muted
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Vista Previa Sepia</h3>
                    {processedVideoUrl ? (
                      <video
                        src={processedVideoUrl}
                        className="w-full rounded-lg shadow-md"
                        controls
                      />
                    ) : (
                      <div className="w-full aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                        <p className="text-gray-400">Procesando...</p>
                      </div>
                    )}
                  </div>
                </div>

                <canvas ref={canvasRef} className="hidden" />

                {isProcessing && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Procesando video...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-amber-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    onClick={processVideo}
                    disabled={isProcessing}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      <>
                        <Video className="w-5 h-5" />
                        Aplicar Filtro Sepia
                      </>
                    )}
                  </button>

                  {processedVideoUrl && (
                    <button
                      onClick={downloadVideo}
                      className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Download className="w-5 h-5" />
                      Descargar
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setVideoUrl('');
                      setVideoFile(null);
                      setProcessedVideoUrl('');
                      setProgress(0);
                    }}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors"
                  >
                    Nuevo Video
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">¿Qué es el filtro Sepia?</h2>
            <p className="text-gray-600 leading-relaxed">
              El filtro sepia es un efecto fotográfico que da a las imágenes y videos un tono cálido marrón-amarillento,
              similar a las fotografías antiguas. Este efecto se logra mediante una transformación matemática de los
              valores RGB de cada píxel, creando ese característico aspecto vintage y nostálgico.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
