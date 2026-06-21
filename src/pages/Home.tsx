import { useRef, useState } from 'react';
import { Camera, VideoOff, Info, Hand } from 'lucide-react';
import { CameraFeed } from '../components/CameraFeed';
import { HandOverlay } from '../components/HandOverlay';
import { TrajectoryCanvas } from '../components/TrajectoryCanvas';
import { GestureIndicator } from '../components/GestureIndicator';
import { PPTSimulator } from '../components/PPTSimulator';
import { StatusBar } from '../components/StatusBar';
import { RegionMappingPanel } from '../components/RegionMappingPanel';
import { useHandTracking } from '../hooks/useHandTracking';
import { useStaticGesture } from '../hooks/useStaticGesture';
import { useTrajectory } from '../hooks/useTrajectory';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAppStore } from '../store/useAppStore';

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showHelp, setShowHelp] = useState(false);
  const cameraEnabled = useAppStore((s) => s.cameraEnabled);
  const { sendTrajectory } = useWebSocket();

  const { start, stop } = useHandTracking({ videoRef });

  useStaticGesture();
  useTrajectory({ sendTrajectory });

  const toggleCamera = () => {
    if (cameraEnabled) {
      stop();
    } else {
      start();
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #00F0FF 0%, transparent 70%)' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[700px] h-[700px] rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #FF6B35 0%, transparent 70%)' }} />
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(#00F0FF 1px, transparent 1px), linear-gradient(90deg, #00F0FF 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }} />
      </div>

      <div className="relative z-10 max-w-[1700px] mx-auto px-6 py-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center shadow-lg"
              style={{ boxShadow: '0 0 30px rgba(0,240,255,0.25)' }}>
              <Hand size={26} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider"
                style={{ fontFamily: "'Orbitron', sans-serif" }}>
                Gesture<span className="text-cyan-400">PPT</span>
                <span className="text-xs font-normal ml-2 px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-300">
                  MULTI-USER
                </span>
              </h1>
              <p className="text-xs text-slate-400">多人协同手势演示控制系统 · 三屏独立联动</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <RegionMappingPanel />
            <button
              onClick={() => setShowHelp(!showHelp)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
                showHelp ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-300' : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
              }`}
            >
              <Info size={18} />
              <span className="text-sm">手势说明</span>
            </button>
            <button
              onClick={toggleCamera}
              className={`px-5 py-2 rounded-lg flex items-center gap-2 font-medium transition-all ${
                cameraEnabled
                  ? 'bg-red-500/20 border border-red-400/50 text-red-300 hover:bg-red-500/30'
                  : 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/30'
              }`}
              style={!cameraEnabled ? { boxShadow: '0 0 20px rgba(0,240,255,0.2)' } : undefined}
            >
              {cameraEnabled ? <VideoOff size={18} /> : <Camera size={18} />}
              <span className="text-sm">{cameraEnabled ? '关闭摄像头' : '开启摄像头'}</span>
            </button>
          </div>
        </div>

        <div className="mb-4">
          <StatusBar />
        </div>

        {showHelp && (
          <div className="mb-4 p-5 rounded-xl backdrop-blur-md bg-white/5 border border-cyan-400/20">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { icon: '✊', label: '握拳', desc: '对应区域下一页', color: 'text-cyan-300' },
                { icon: '🖐️', label: '张开手掌', desc: '对应区域上一页', color: 'text-emerald-300' },
                { icon: '☝️', label: '食指指天', desc: '对应区域全屏', color: 'text-yellow-300' },
                { icon: '⭕', label: '画圆圈', desc: '对应区域目录页', color: 'text-orange-300' },
                { icon: '🔺', label: '画三角形', desc: '对应区域首页', color: 'text-pink-300' },
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center gap-1 text-center p-2 rounded-lg bg-white/5">
                  <div className="text-3xl">{item.icon}</div>
                  <div className={`text-sm font-bold ${item.color}`}>{item.label}</div>
                  <div className="text-xs text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="relative rounded-2xl overflow-hidden backdrop-blur-md bg-black/30 border border-white/10 shadow-2xl"
              style={{ aspectRatio: '4/3' }}>
              {!cameraEnabled ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    <VideoOff size={36} className="text-slate-500" />
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-medium text-slate-300 mb-1">摄像头未开启</div>
                    <div className="text-sm text-slate-500">点击右上角按钮开始多人手势识别</div>
                    <div className="text-[11px] text-slate-600 mt-2">最多支持 4 人同时追踪</div>
                  </div>
                </div>
              ) : (
                <>
                  <CameraFeed ref={videoRef} />
                  <HandOverlay width={640} height={480} />
                  <TrajectoryCanvas width={640} height={480} />
                </>
              )}

              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/50 backdrop-blur-sm text-xs text-slate-300 border border-white/10 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                LIVE · 多人模式
              </div>
            </div>

            <GestureIndicator />
          </div>

          <div className="lg:col-span-7">
            <PPTSimulator />
          </div>
        </div>

        <div className="mt-5 text-center text-[11px] text-slate-500 space-y-1">
          <div>MediaPipe Hands (max 4) · Node.js WebSocket · PCA 旋转不变识别 · 多人三屏协同</div>
          <div className="text-[10px] text-slate-600">每人通过分屏配置控制独立 PPT 区域，操作互不干扰，实时同步全端</div>
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
