import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Home, List, ChevronLeft, ChevronRight, Maximize2, Minimize2, Users } from 'lucide-react';
import type { RegionId } from '../../shared/types';
import { REGION_DISPLAY_NAMES, REGION_COLORS, USER_DISPLAY_NAMES } from '../utils/constants';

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
    items: ['使用 MediaPipe Hands 捕捉 21 个手部关键点', '多人协同控制，每人独立屏幕区域', '静态手势 + 空间轨迹双重控制', 'Node.js 后端实时识别'],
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
    items: ['⭕ 画圆圈 — 跳转到目录页', '🔺 画三角形 — 跳转到首页', '轨迹自动录制与识别', '每人独立控制所属区域'],
  },
  {
    title: '系统架构',
    subtitle: '技术栈概览',
    items: ['前端: React 18 + TypeScript + Vite', '视觉: MediaPipe Hands (WebAssembly, 最多4手)', '后端: Express + WebSocket + 多人轨迹识别', 'AI: PCA旋转不变 + 几何特征识别'],
  },
  {
    title: '多人协同',
    subtitle: '三屏映射机制',
    items: ['用户A → 左屏：背景介绍', '用户B → 中屏：核心讲解', '用户C → 右屏：补充数据', '每人独立翻页，互不干扰'],
  },
  {
    title: '实时演示',
    subtitle: '现在就试试看',
    items: ['✊ 握拳翻下一页', '🖐️ 张开手掌返回上一页', '☝️ 食指指天进入全屏', '⭕ 画圆圈跳到目录', '🔺 画三角形回到首页'],
  },
  {
    title: 'Q & A',
    subtitle: '感谢聆听',
    items: ['支持最多4人同时操控', '分屏映射可自定义配置', '可扩展到真实Office Add-in', '鲁棒性：光照补偿+旋转不变性'],
  },
];

interface RegionCardProps {
  regionId: RegionId;
}

function RegionSlide({ regionId }: RegionCardProps) {
  const region = useAppStore((s) => s.pptState.regions[regionId]);
  const activeRegion = useAppStore((s) => s.pptState.activeRegion);
  const setActiveRegion = useAppStore((s) => s.setActiveRegion);
  const pptNextPage = useAppStore((s) => s.pptNextPage);
  const pptPrevPage = useAppStore((s) => s.pptPrevPage);
  const pptToggleFullscreen = useAppStore((s) => s.pptToggleFullscreen);
  const pptGoToHome = useAppStore((s) => s.pptGoToHome);
  const pptGoToDirectory = useAppStore((s) => s.pptGoToDirectory);

  const { currentPage, totalPages, isFullscreen, mode } = region;
  const color = REGION_COLORS[regionId];
  const isActive = activeRegion === regionId;
  const slide = slideContents[currentPage] || slideContents[0];

  const [expanded, setExpanded] = useState(false);

  const effectiveFullscreen = isFullscreen || expanded;

  return (
    <div
      className={`relative flex-1 bg-gradient-to-br from-white to-slate-100 rounded-xl overflow-hidden shadow-xl transition-all duration-500 border-2 ${
        effectiveFullscreen
          ? 'fixed inset-4 z-40 rounded-none'
          : isActive
            ? 'scale-[1.01]'
            : 'opacity-95 hover:opacity-100'
      }`}
      style={{
        borderColor: isActive ? color + '99' : 'transparent',
        boxShadow: isActive ? `0 0 25px ${color}55` : undefined,
      }}
      onClick={() => !effectiveFullscreen && setActiveRegion(regionId)}
    >
      <div
        className="absolute top-0 left-0 right-0 h-1.5"
        style={{ backgroundColor: color }}
      />

      <div className="absolute top-3 left-3 flex items-center gap-2 z-20">
        <div
          className="px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1.5"
          style={{ backgroundColor: color + '25', color }}
        >
          <Users size={12} />
          {REGION_DISPLAY_NAMES[regionId]}
        </div>
      </div>

      <div className="absolute inset-0 flex flex-col p-5 md:p-8" style={{ pointerEvents: 'none' }}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 pr-16">
            <div
              className={`text-xl md:text-2xl font-bold text-slate-800 mb-1 ${
                slide.isDirectory || slide.isHome ? 'text-cyan-600' : ''
              }`}
            >
              {slide.title}
            </div>
            <div className="text-xs md:text-sm text-slate-500">{slide.subtitle}</div>
          </div>
          {slide.isDirectory && (
            <div className="w-9 h-9 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-600">
              <List size={18} />
            </div>
          )}
          {slide.isHome && (
            <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <Home size={18} />
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-center gap-2">
          {slide.items.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-slate-700 text-sm md:text-base"
              style={{ animation: `fadeInUp 0.4s ease-out ${i * 0.08}s both` }}
            >
              {!slide.isDirectory && <span style={{ color }} className="mt-1">▸</span>}
              {slide.isDirectory && (
                <span
                  className="w-5 h-5 rounded text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: color + '25', color }}
                >
                  {i + 1}
                </span>
              )}
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div
          className="flex items-center justify-between pt-3 border-t border-slate-200"
          style={{ pointerEvents: 'auto' }}
        >
          <div className="flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                pptGoToHome(regionId);
              }}
              className="w-8 h-8 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="首页"
            >
              <Home size={14} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                pptGoToDirectory(regionId);
              }}
              className="w-8 h-8 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="目录"
            >
              <List size={14} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                pptPrevPage(regionId);
              }}
              className="w-8 h-8 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-30"
              disabled={currentPage === 0}
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-xs text-slate-500 font-medium">
              {currentPage + 1}/{totalPages}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                pptNextPage(regionId);
              }}
              className="w-8 h-8 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-30"
              disabled={currentPage === totalPages - 1}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (isFullscreen) pptToggleFullscreen(regionId);
              else setExpanded(!expanded);
            }}
            className="w-8 h-8 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
            title={effectiveFullscreen ? '退出全屏' : '全屏'}
          >
            {effectiveFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {mode !== 'normal' && (
        <div
          className="absolute top-3 right-3 px-2 py-0.5 rounded text-[10px] font-medium z-20"
          style={{
            backgroundColor: mode === 'directory' ? '#0ea5e930' : '#10b98130',
            color: mode === 'directory' ? '#0ea5e9' : '#10b981',
          }}
        >
          {mode === 'directory' ? '目录' : '首页'}
        </div>
      )}
    </div>
  );
}

export function PPTSimulator() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between mb-1">
        <div className="text-sm text-slate-300 font-medium flex items-center gap-2">
          <Users size={16} className="text-cyan-400" />
          三屏分屏协同演示（点击激活）
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: REGION_COLORS.left }} /> 左屏
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: REGION_COLORS.center }} /> 中屏
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: REGION_COLORS.right }} /> 右屏
        </div>
      </div>
      <div className="flex gap-3 w-full" style={{ minHeight: 420 }}>
        <RegionSlide regionId="left" />
        <RegionSlide regionId="center" />
        <RegionSlide regionId="right" />
      </div>
    </div>
  );
}
