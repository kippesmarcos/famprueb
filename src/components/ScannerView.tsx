import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, Scan, Upload, CheckCircle, AlertCircle, RotateCcw, Plus, X } from 'lucide-react';
import Tesseract from 'tesseract.js';
import { Product } from '../types';

interface ScannedProduct {
  name: string;
  price: number;
  confidence: number;
}

interface ScannerViewProps {
  onProductsScanned: (products: Product[]) => void;
  categories: any[];
}

const ScannerView: React.FC<ScannerViewProps> = ({ onProductsScanned, categories }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScannedProduct[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualProduct, setManualProduct] = useState({ name: '', price: '' });
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Limpiar stream al desmontar
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    try {
      setError(null);
      
      // Configuración optimizada para diferentes dispositivos
      const constraints = {
        video: {
          facingMode: 'environment', // Cámara trasera en móviles
          width: { ideal: 1920, max: 1920 },
          height: { ideal: 1080, max: 1080 },
          aspectRatio: { ideal: 16/9 }
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
      
      setShowCamera(true);
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('No se pudo acceder a la cámara. Verifica los permisos o usa la opción de subir imagen.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Configurar el canvas con las dimensiones del video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Dibujar el frame actual del video en el canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convertir a blob y procesar
    canvas.toBlob((blob) => {
      if (blob) {
        processImage(blob);
      }
    }, 'image/jpeg', 0.9);

    stopCamera();
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processImage(file);
    }
  };

  const processImage = async (imageFile: Blob | File) => {
    setIsProcessing(true);
    setError(null);
    setScanResult([]);

    try {
      // Configuración optimizada de Tesseract para español y números
      const { data: { text } } = await Tesseract.recognize(
        imageFile,
        'spa+eng', // Español e inglés
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              console.log(`Procesando: ${Math.round(m.progress * 100)}%`);
            }
          },
          tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚáéíóúÑñ0123456789$.,- ',
          tessedit_pageseg_mode: Tesseract.PSM.AUTO,
        }
      );

      console.log('Texto reconocido:', text);
      
      // Procesar el texto reconocido
      const products = parseScannedText(text);
      setScanResult(products);
      
      if (products.length === 0) {
        setError('No se pudieron detectar productos en la imagen. Intenta con mejor iluminación o agrega productos manualmente.');
      }

    } catch (err) {
      console.error('Error processing image:', err);
      setError('Error al procesar la imagen. Intenta nuevamente o sube una imagen más clara.');
    } finally {
      setIsProcessing(false);
    }
  };

  const parseScannedText = (text: string): ScannedProduct[] => {
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    const products: ScannedProduct[] = [];
    
    for (const line of lines) {
      // Buscar patrones como "Producto $1000" o "Producto 1000"
      const priceMatch = line.match(/(.+?)[\s]*[\$]?[\s]*(\d{1,6}(?:[.,]\d{2})?)\s*$/);
      
      if (priceMatch) {
        const name = priceMatch[1].trim().replace(/[^\w\sÁÉÍÓÚáéíóúÑñ]/g, '');
        const priceStr = priceMatch[2].replace(',', '.');
        const price = parseFloat(priceStr);
        
        if (name.length >= 3 && price > 0 && price < 1000000) {
          products.push({
            name: name.charAt(0).toUpperCase() + name.slice(1).toLowerCase(),
            price: Math.round(price),
            confidence: 0.8
          });
        }
      }
    }
    
    // Eliminar duplicados
    const uniqueProducts = products.filter((product, index, self) => 
      index === self.findIndex(p => p.name.toLowerCase() === product.name.toLowerCase())
    );
    
    return uniqueProducts;
  };

  const addManualProduct = () => {
    if (!manualProduct.name.trim() || !manualProduct.price) return;

    const newProduct: ScannedProduct = {
      name: manualProduct.name.trim(),
      price: parseFloat(manualProduct.price),
      confidence: 1.0
    };

    setScanResult(prev => [...prev, newProduct]);
    setManualProduct({ name: '', price: '' });
    setShowManualAdd(false);
  };

  const removeScannedProduct = (index: number) => {
    setScanResult(prev => prev.filter((_, i) => i !== index));
  };

  const confirmScan = () => {
    if (scanResult.length === 0) return;

    const products: Product[] = scanResult.map((scanned, index) => ({
      id: `scanned-${Date.now()}-${index}`,
      name: scanned.name,
      price: scanned.price,
      category: categories[0]?.id || 'general'
    }));

    onProductsScanned(products);
    setScanResult([]);
    setIsScanning(false);
  };

  const resetScan = () => {
    setScanResult([]);
    setError(null);
    setIsProcessing(false);
    stopCamera();
  };

  if (!isScanning) {
    return (
      <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 border border-blue-200">
        <div className="text-center">
          <div className="mb-6">
            <Scan className="h-16 w-16 text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold text-blue-900 mb-2">
              Escaneo de Productos
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Escanea tu libreta de ventas para agregar productos automáticamente
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => setIsScanning(true)}
              className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Camera className="h-5 w-5" />
              Iniciar Escaneo
            </button>

            <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded-lg">
              <p className="font-medium mb-1">💡 Consejos para un mejor escaneo:</p>
              <ul className="text-left space-y-1">
                <li>• Asegúrate de tener buena iluminación</li>
                <li>• Mantén la libreta plana y estable</li>
                <li>• Escribe con letra clara y legible</li>
                <li>• Incluye el precio junto al nombre del producto</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-xl p-4 sm:p-6 border border-blue-200">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-blue-900">Escanear Productos</h2>
        <button
          onClick={() => setIsScanning(false)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X className="h-5 w-5 text-gray-500" />
        </button>
      </div>

      {/* Controles de escaneo */}
      {!showCamera && !isProcessing && scanResult.length === 0 && (
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={startCamera}
              className="px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Camera className="h-5 w-5" />
              Usar Cámara
            </button>
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Upload className="h-5 w-5" />
              Subir Imagen
            </button>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      )}

      {/* Vista de cámara */}
      {showCamera && (
        <div className="mb-6">
          <div className="relative bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              className="w-full h-64 sm:h-80 object-cover"
              playsInline
              muted
            />
            <div className="absolute inset-0 border-2 border-dashed border-white/50 m-4 rounded-lg flex items-center justify-center">
              <div className="text-white text-center">
                <Scan className="h-8 w-8 mx-auto mb-2 opacity-75" />
                <p className="text-sm opacity-75">Posiciona la libreta en el marco</p>
              </div>
            </div>
          </div>
          
          <div className="flex gap-4 mt-4">
            <button
              onClick={captureImage}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Camera className="h-5 w-5" />
              Capturar
            </button>
            
            <button
              onClick={stopCamera}
              className="px-4 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Canvas oculto para captura */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Estado de procesamiento */}
      {isProcessing && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-blue-600 font-medium">Procesando imagen...</p>
          <p className="text-sm text-gray-500 mt-1">Esto puede tomar unos segundos</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2 text-red-800">
            <AlertCircle className="h-5 w-5" />
            <p className="font-medium">Error</p>
          </div>
          <p className="text-red-700 text-sm mt-1">{error}</p>
        </div>
      )}

      {/* Resultados del escaneo */}
      {scanResult.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Productos Detectados ({scanResult.length})
            </h3>
            <button
              onClick={() => setShowManualAdd(true)}
              className="px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium rounded-lg transition-all flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Agregar Manual
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {scanResult.map((product, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">{product.name}</h4>
                  <p className="text-sm text-green-600 font-semibold">${product.price.toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    product.confidence > 0.9 
                      ? 'bg-green-100 text-green-700' 
                      : product.confidence > 0.7 
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {product.confidence === 1.0 ? 'Manual' : `${Math.round(product.confidence * 100)}%`}
                  </span>
                  <button
                    onClick={() => removeScannedProduct(index)}
                    className="p-1 hover:bg-red-100 text-red-500 rounded transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 text-sm">
              <strong>En caso de que falten productos puedes colocarlos manualmente o realizar nuevamente un Escaneo</strong>
            </p>
          </div>

          <div className="flex gap-4">
            <button
              onClick={confirmScan}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <CheckCircle className="h-5 w-5" />
              Confirmar Productos ({scanResult.length})
            </button>
            
            <button
              onClick={resetScan}
              className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="h-5 w-5" />
              Escanear Nuevamente
            </button>
          </div>
        </div>
      )}

      {/* Modal agregar producto manual */}
      {showManualAdd && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Agregar Producto Manual</h3>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre del producto
                </label>
                <input
                  type="text"
                  value={manualProduct.name}
                  onChange={(e) => setManualProduct(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Detergente Líquido"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Precio
                </label>
                <input
                  type="number"
                  value={manualProduct.price}
                  onChange={(e) => setManualProduct(prev => ({ ...prev, price: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowManualAdd(false)}
                className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium rounded-lg transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={addManualProduct}
                disabled={!manualProduct.name.trim() || !manualProduct.price}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-all"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScannerView;