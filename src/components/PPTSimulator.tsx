import { useAppStore } from '../store/useAppStore';
import { Home, List, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';

const slideContents = [
  {
    title: '目录',
    subtitle: '演讲内容概览',
    items: ['项目介绍', '技术架构', '手势控制', '空间手势', '实时演示', 'Q&A'],
    isDirectory: true,
  },
  {
    title: '欢迎',
    subtitle: '手势控制 PPT 演示系统',
    items: ['使用 MediaPipe Hands 捕捉 21 个手部关键点', '静态手势 + 空间轨迹双重控制', 'Node.js 后端实时识别', 'WebSocket 低延迟通信'],
    isHome: true,
  },
  {
    title: '静态手势控制',
    subtitle: '基础手部姿态',
    items: ['✊ 握拳 — 切换到下一页', '🖐️ 张开手掌 — 切换到上一页', '☝️ 食指指天 — 进入/退出全屏', '食指指天同时移动 — 开始录制轨迹'],
  },
  {
    title: '空间手势',
    subtitle: '空中画形状触发跳转',
    items: ['⭕ 画圆圈 — 跳转到目录页', '🔺 画三角形 — 跳转到首页', '轨迹自动录制与识别', 'LSTM 模型实时分类'],
  },
  {
    title: '系统架构',
    subtitle: '技术栈概览',
    items: ['前端: React 18 + TypeScript + Vite', '视觉: MediaPipe Hands (WebAssembly)', '后端: Express + WebSocket + 轨迹识别', 'AI: TensorFlow.js LSTM 模型'],
  },
  {
    title: '使用流程',
    subtitle: '如何开始演示',
    items: ['1. 点击"开启摄像头"授权访问', '2. 将手放在摄像头可见范围内', '3. 使用握拳/张开控制翻页', '4. 食指指天在空中画圆圈或三角形'],
  },
  {
    title: '实时演示',
    subtitle: '现在就试试看',
    items: ['✊ 握拳翻到下一页', '🖐️ 张开手掌返回上一页', '☝️ 食指指天进入全屏', '⭕ 画圆圈跳到目录', '🔺 画三角形回到首页'],
  },
  {
    title: 'Q & A',
    subtitle: '感谢聆听',
    items: ['技术文档已提供', '模型训练脚本见 python/ 目录', '支持自定义手势扩展', '可对接 Office Web Add-in 控制真实 PPT'],
  },
];

export function PPTSimulator() {
  const { currentPage, totalPages, isFullscreen, mode } = useAppStore((s) => s.pptState);
  const pptNextPage = useAppStore((s) => s.pptNextPage);
  const pptPrevPage = useAppStore((s) => s.pptPrevPage);
  const pptToggleFullscreen = useAppStore((s) => s.pptToggleFullscreen);
  const pptGoToHome = useAppStore((s) => s.pptGoToHome);
  const pptGoToDirectory = useAppStore((s) => s.pptGoToDirectory);

  const slide = slideContents[currentPage] || slideContents[0];

  return (
    <div
      className={`relative bg-gradient-to-br from-white to-slate-100 rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 ${
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none'
          : 'aspect-[4/3]'
      }`}
    >
      <div className="absolute inset-0 flex flex-col p-8 md:p-12">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div
              className={`text-3xl md:text-4xl font-bold text-slate-800 mb-2 ${
                slide.isDirectory || slide.isHome ? 'text-cyan-600' : ''
              }`}
            >
              {slide.title}
            </div>
            <div className="text-lg text-slate-500">{slide.subtitle}</div>
          </div>
          {slide.isDirectory && (
            <div className="w-12 h-12 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-600">
              <List size={24} />
            </div>
          )}
          {slide.isHome && (
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <Home size={24} />
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3">
          {slide.items.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 text-slate-700 text-base md:text-xl"
              style={{
                animation: `fadeInUp 0.5s ease-out ${i * 0.1}s both`,
              }}
            >
              {!slide.isDirectory && <span className="text-cyan-500 mt-1">▸</span>}
              {slide.isDirectory && (
                <span className="w-6 h-6 rounded bg-cyan-100 text-cyan-600 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-1">
                  {i + 1}
                </span>
              )}
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2">
            <button
              onClick={pptGoToHome}
              className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="首页"
            >
              <Home size={16} />
            </button>
            <button
              onClick={pptGoToDirectory}
              className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="目录"
            >
              <List size={16} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={pptPrevPage}
              className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-30"
              disabled={currentPage === 0}
            >
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm text-slate-500 font-medium">
              {currentPage + 1} / {totalPages}
            </span>
            <button
              onClick={pptNextPage}
              className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-30"
              disabled={currentPage === totalPages - 1}
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <button
            onClick={pptToggleFullscreen}
            className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
            title={isFullscreen ? '退出全屏' : '全屏'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {mode !== 'normal' && (
        <div className="absolute top-3 right-3 px-2 py-1 rounded text-xs font-medium"
          style={{
            backgroundColor: mode === 'directory' ? '#0ea5e930' : '#10b98130',
            color: mode === 'directory' ? '#0ea5e9' : '#10b981',
          }}>
          {mode === 'directory' ? '目录页' : '首页'}
        </div>
      )}
    </div>
  );
}
