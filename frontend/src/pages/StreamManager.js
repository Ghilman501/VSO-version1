import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  UploadSimple, Trash, ArrowLeft, FileVideo, DownloadSimple, CheckCircle,
  Clock, ArrowsClockwise, X, Download
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api/v1`;
const FORMATS = ['mp4', 'mov', 'avi', 'webm', 'mkv'];

export default function StreamManager() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [convertVideo, setConvertVideo] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState('mp4');
  const [converting, setConverting] = useState(false);

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    try {
      const { data } = await axios.get(`${API}/videos`, { withCredentials: true });
      setVideos(data.videos || []);
    } catch (_) {
      toast.error('Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  const uploadFiles = async (files) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        await axios.post(`${API}/videos/upload`, formData, { withCredentials: true });
        toast.success(`Uploaded ${file.name}`);
      } catch (_) {
        toast.error(`Failed to upload ${file.name}`);
      }
    }
    setUploading(false);
    loadVideos();
  };

  const handleFileChange = (e) => uploadFiles(Array.from(e.target.files));

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    uploadFiles(Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('video/')));
  };

  const handleDelete = async (video_id) => {
    try {
      await axios.delete(`${API}/videos/${video_id}`, { withCredentials: true });
      setVideos(videos.filter(v => v.video_id !== video_id));
      toast.success('Video removed');
    } catch (_) {
      toast.error('Failed to delete video');
    }
  };

  const handleConvert = async () => {
    if (!convertVideo) return;
    setConverting(true);
    try {
      await axios.post(`${API}/videos/${convertVideo.video_id}/convert`, { format: selectedFormat }, { withCredentials: true });
      toast.success(`Conversion queued: ${convertVideo.filename} → .${selectedFormat}`);
      setConvertVideo(null);
    } catch (_) {
      toast.error('Conversion failed to start');
    } finally {
      setConverting(false);
    }
  };

  const handleDownload = async (video) => {
    try {
      const { data } = await axios.get(`${API}/videos/download-token`, { withCredentials: true });
      const url = `${API}/videos/${video.video_id}/download?token=${encodeURIComponent(data.token)}`;
      const link = document.createElement('a');
      link.href = url;
      link.download = video.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Downloading ${video.filename}`);
    } catch (_) {
      toast.error('Download failed');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="w-full px-8 lg:px-12 py-5 flex items-center justify-between bg-white sticky top-0 z-50 border-b border-black/5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md fluid-gradient-static" />
          <span className="text-xl font-black tracking-tight text-black">VSO</span>
        </div>
        <Button
          data-testid="back-to-dashboard-button"
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="rounded-full text-black hover:bg-black/5"
        >
          <ArrowLeft size={18} weight="bold" className="mr-2" />
          Back to Workspace
        </Button>
      </header>

      {/* Hero */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-[36px] overflow-hidden fluid-gradient px-8 sm:px-14 lg:px-20 py-14 lg:py-20">
          <div className="relative z-10 max-w-5xl mx-auto text-center">
            <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-4 inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
              STREAM &amp; INPUT MANAGER
            </div>
            <h1 className="text-white font-black tracking-tight leading-[0.95]" style={{ fontSize: 'clamp(2.2rem, 6vw, 5rem)' }} data-testid="streams-title">
              All your mission <span className="display-italic">streams</span>
            </h1>
            <p className="mt-6 text-white/95 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Add, drop, organize, and export your aerial footage in any format.
            </p>
          </div>
        </div>
      </section>

      {/* Drop Zone */}
      <section className="px-4 sm:px-6 lg:px-8 mt-8">
        <div className="max-w-6xl mx-auto">
          <div
            data-testid="dropzone"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-3xl border-2 border-dashed p-12 text-center cursor-pointer transition-all ${
              dragOver ? 'border-[#FF2E63] bg-[#FF2E63]/5' : 'border-black/15 hover:border-[#FF2E63]/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
              data-testid="multi-upload-input"
            />
            <div className="w-14 h-14 rounded-2xl fluid-gradient-static mx-auto flex items-center justify-center mb-4">
              <UploadSimple size={28} weight="bold" color="#FFFFFF" />
            </div>
            <div className="text-xl font-bold text-black">
              {uploading ? 'Uploading…' : 'Drop videos here or click to upload'}
            </div>
            <div className="text-sm text-black/50 mt-2">
              MP4 · MOV · AVI · WebM · MKV — Multiple files supported
            </div>
          </div>
        </div>
      </section>

      {/* Video List */}
      <section className="px-4 sm:px-6 lg:px-8 mt-10 mb-16">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-xs font-mono tracking-widest text-[#FF2E63]">// LIBRARY</div>
              <h2 className="text-2xl font-bold text-black mt-1">Your Mission Videos</h2>
            </div>
            <div className="text-sm text-black/50">{videos.length} {videos.length === 1 ? 'video' : 'videos'}</div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-black/50">Loading streams…</div>
          ) : videos.length === 0 ? (
            <div className="rounded-2xl border border-black/10 p-12 text-center" data-testid="empty-state">
              <FileVideo size={48} weight="duotone" className="mx-auto text-black/30 mb-3" />
              <p className="text-black/60 font-medium">No videos uploaded yet</p>
              <p className="text-sm text-black/40 mt-1">Drop your first mission video above to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {videos.map((video) => (
                <div
                  key={video.video_id}
                  data-testid={`video-card-${video.video_id}`}
                  className="rounded-2xl border border-black/10 overflow-hidden bg-white hover:border-[#FF2E63]/40 transition-all hover:shadow-lg"
                >
                  <div className="relative h-40 fluid-gradient-static">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <FileVideo size={48} weight="duotone" color="#FFFFFF" />
                    </div>
                    <div className="absolute top-3 right-3 backdrop-blur-md bg-black/40 px-2 py-1 rounded text-white text-[10px] font-mono">
                      {video.status === 'uploaded' ? 'READY' : video.status?.toUpperCase()}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="font-bold text-black truncate" title={video.filename}>{video.filename}</div>
                    <div className="text-xs text-black/40 mt-1 font-mono flex items-center gap-1.5">
                      <Clock size={12} weight="bold" />
                      {new Date(video.upload_time).toLocaleString()}
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        data-testid={`download-${video.video_id}`}
                        onClick={() => handleDownload(video)}
                        className="flex-1 px-3 py-2 rounded-lg bg-black/5 hover:bg-black/10 text-sm font-medium text-black transition-colors flex items-center justify-center gap-1.5"
                        title="Download original file"
                      >
                        <Download size={14} weight="bold" />
                        Download
                      </button>
                      <button
                        data-testid={`convert-${video.video_id}`}
                        onClick={() => { setConvertVideo(video); setSelectedFormat('mp4'); }}
                        className="flex-1 px-3 py-2 rounded-lg bg-black/5 hover:bg-black/10 text-sm font-medium text-black transition-colors flex items-center justify-center gap-1.5"
                      >
                        <DownloadSimple size={14} weight="bold" />
                        Convert
                      </button>
                      <button
                        data-testid={`stabilize-${video.video_id}`}
                        onClick={() => navigate(`/stabilize?video=${video.video_id}`)}
                        className="flex-1 px-3 py-2 rounded-lg text-white text-sm font-semibold transition-all"
                        style={{ background: 'linear-gradient(135deg, #FF1A8C 0%, #FF4500 100%)' }}
                      >
                        Stabilize
                      </button>
                      <button
                        data-testid={`delete-${video.video_id}`}
                        onClick={() => handleDelete(video.video_id)}
                        className="p-2 rounded-lg hover:bg-red-50 text-black/50 hover:text-red-600 transition-colors"
                      >
                        <Trash size={16} weight="bold" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Convert Modal */}
      <Dialog open={!!convertVideo} onOpenChange={(open) => !open && setConvertVideo(null)}>
        <DialogContent className="max-w-md p-0 border-none bg-transparent shadow-none">
          <div className="rounded-3xl overflow-hidden fluid-gradient-static p-8" data-testid="convert-modal">
            <DialogHeader className="text-left">
              <div className="text-xs font-bold tracking-[0.2em] text-white/90 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-yellow-300 inline-block" />
                EXPORT FORMAT
              </div>
              <DialogTitle className="text-white text-3xl font-black tracking-tight">
                Convert <span className="display-italic">video</span>
              </DialogTitle>
              <DialogDescription className="text-white/85 mt-1">
                Save <span className="font-mono">{convertVideo?.filename}</span> in a new format.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-6 grid grid-cols-5 gap-2">
              {FORMATS.map(f => (
                <button
                  key={f}
                  data-testid={`format-${f}`}
                  onClick={() => setSelectedFormat(f)}
                  className={`py-3 rounded-xl font-bold text-sm uppercase transition-all ${
                    selectedFormat === f ? 'bg-white text-black' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <Button
              data-testid="convert-confirm-button"
              onClick={handleConvert}
              disabled={converting}
              className="w-full mt-6 h-12 rounded-full bg-white text-black hover:bg-black hover:text-white font-bold transition-all pill-lift flex items-center justify-center gap-2"
            >
              {converting ? <ArrowsClockwise size={16} weight="bold" className="animate-spin" /> : <CheckCircle size={16} weight="bold" />}
              {converting ? 'Queuing…' : `Convert to .${selectedFormat}`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
