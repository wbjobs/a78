import { useState } from 'react';
import { Settings, X, MapPin, Users, Check, ChevronDown } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { RegionId, UserId, HandId } from '../../shared/types';
import {
  MULTI_USER_COLORS,
  REGION_COLORS,
  REGION_DISPLAY_NAMES,
  USER_DISPLAY_NAMES,
  DEFAULT_USER_ASSIGNMENT,
} from '../utils/constants';

export function RegionMappingPanel() {
  const [open, setOpen] = useState(false);
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const hands = useAppStore((s) => s.hands);
  const getHandUserId = useAppStore((s) => s.getHandUserId);
  const getHandRegion = useAppStore((s) => s.getHandRegion);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);
  const assignHandToRegion = useAppStore((s) => s.assignHandToRegion);
  const getHandColor = useAppStore((s) => s.getHandColor);

  const regionOptions: RegionId[] = ['left', 'center', 'right'];
  const userOptions: UserId[] = ['user_A', 'user_B', 'user_C', 'user_D'];

  const resetToDefault = () => {
    DEFAULT_USER_ASSIGNMENT.forEach((cfg) => {
      const handId = (Object.keys(hands).find(
        (hid) => hands[hid as HandId]?.userId === cfg.userId,
      ) || `hand_${cfg.userId}`) as HandId;
      assignHandToRegion(handId, cfg.userId, cfg.regionId);
    });
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-4 py-2 rounded-lg flex items-center gap-2 transition-all bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
      >
        <Settings size={18} />
        <span className="text-sm">分屏配置</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#0f1e36] border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center">
                  <MapPin size={20} className="text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">分屏映射配置</h2>
                  <p className="text-xs text-slate-400">为每位用户分配控制区域</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {regionOptions.map((regionId) => (
                  <div
                    key={regionId}
                    className="p-4 rounded-xl bg-white/5 border"
                    style={{ borderColor: REGION_COLORS[regionId] + '40' }}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: REGION_COLORS[regionId] + '30' }}
                      >
                        <MapPin size={12} style={{ color: REGION_COLORS[regionId] }} />
                      </span>
                      <div>
                        <div className="text-sm font-bold" style={{ color: REGION_COLORS[regionId] }}>
                          {REGION_DISPLAY_NAMES[regionId]}
                        </div>
                        <div className="text-[10px] text-slate-500">PPT 屏幕区域</div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {activeHandIds
                        .filter((hid) => getHandRegion(hid) === regionId)
                        .map((hid) => {
                          const color = getHandColor(hid);
                          const name = getHandDisplayName(hid);
                          const userId = getHandUserId(hid);
                          return (
                            <div
                              key={hid}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-md text-xs"
                              style={{ backgroundColor: color + '15', border: `1px solid ${color}30` }}
                            >
                              <span
                                className="w-2 h-2 rounded-full flex-shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <span style={{ color, fontWeight: 600 }}>{name}</span>
                              {userId && (
                                <span className="text-slate-500 ml-auto">{USER_DISPLAY_NAMES[userId]}</span>
                              )}
                            </div>
                          );
                        })}
                      {activeHandIds.filter((hid) => getHandRegion(hid) === regionId).length === 0 && (
                        <div className="px-2 py-2 rounded-md border border-dashed border-white/10 text-[10px] text-slate-600 text-center">
                          暂无用户
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users size={16} className="text-cyan-400" />
                  <span className="text-sm font-medium text-slate-200">用户分配表</span>
                  <span className="text-xs text-slate-500">（为检测到的手分配身份与区域）</span>
                </div>

                {activeHandIds.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-white/10 text-center">
                    <Users size={30} className="text-slate-600 mx-auto mb-2" />
                    <div className="text-sm text-slate-500">尚未检测到任何手部</div>
                    <div className="text-xs text-slate-600 mt-1">
                      开启摄像头并将手伸入画面后，可在此处自定义分配
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-white/10 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-white/5">
                        <tr className="text-left text-xs text-slate-400">
                          <th className="px-4 py-2.5 font-medium">手部 ID</th>
                          <th className="px-4 py-2.5 font-medium">颜色标识</th>
                          <th className="px-4 py-2.5 font-medium">用户身份</th>
                          <th className="px-4 py-2.5 font-medium">控制区域</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeHandIds.map((hid) => (
                          <HandMappingRow
                            key={hid}
                            handId={hid}
                            currentUserId={getHandUserId(hid)}
                            currentRegion={getHandRegion(hid)}
                            color={getHandColor(hid)}
                            name={getHandDisplayName(hid)}
                            userOptions={userOptions}
                            regionOptions={regionOptions}
                            onUpdate={(userId, regionId) => assignHandToRegion(hid, userId, regionId)}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-400/10">
                <div className="text-xs text-cyan-300 font-medium mb-1.5">💡 使用说明</div>
                <ul className="text-[11px] text-slate-400 space-y-1">
                  <li>• 默认 A→左屏 / B→中屏 / C→右屏，按手出现顺序自动分配</li>
                  <li>• 每人独立控制对应 PPT 区域翻页、全屏、导航</li>
                  <li>• 握拳=下一页 / 张开=上一页 / 画圈=目录 / 画三角=首页</li>
                  <li>• 所有操作均同步广播到其他连接的客户端</li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-white/10 bg-white/5">
              <button
                onClick={resetToDefault}
                className="px-4 py-2 rounded-lg text-sm bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
              >
                恢复默认分配
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setOpen(false)}
                  className="px-5 py-2 rounded-lg text-sm bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-300 flex items-center gap-2 transition-colors"
                >
                  <Check size={16} /> 完成配置
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface HandMappingRowProps {
  handId: HandId;
  currentUserId?: UserId;
  currentRegion: RegionId;
  color: string;
  name: string;
  userOptions: UserId[];
  regionOptions: RegionId[];
  onUpdate: (userId: UserId, regionId: RegionId) => void;
}

function HandMappingRow({
  handId,
  currentUserId,
  currentRegion,
  color,
  name,
  userOptions,
  regionOptions,
  onUpdate,
}: HandMappingRowProps) {
  const [userIdOpen, setUserIdOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);

  return (
    <tr className="border-t border-white/5 hover:bg-white/[0.02]">
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span className="text-xs text-slate-300">{name}</span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className="w-5 h-5 rounded-md"
            style={{ backgroundColor: color }}
          />
          <span className="text-[10px] text-slate-500 font-mono">{color.toUpperCase()}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 relative">
        <button
          onClick={() => {
            setUserIdOpen(!userIdOpen);
            setRegionOpen(false);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs transition-colors w-full justify-between"
          style={{
            color: currentUserId ? MULTI_USER_COLORS[currentUserId] : '#94a3b8',
          }}
        >
          <span>
            {currentUserId ? USER_DISPLAY_NAMES[currentUserId] : '未分配'}
          </span>
          <ChevronDown size={12} className="opacity-60" />
        </button>
        {userIdOpen && (
          <div className="absolute left-2 right-2 top-full mt-1 bg-[#0f1e36] border border-white/15 rounded-lg shadow-xl z-50 py-1">
            {userOptions.map((uid) => (
              <button
                key={uid}
                onClick={() => {
                  onUpdate(uid, currentRegion);
                  setUserIdOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 text-xs text-left transition-colors"
                style={{ color: MULTI_USER_COLORS[uid] }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: MULTI_USER_COLORS[uid] }}
                />
                {USER_DISPLAY_NAMES[uid]}
                {currentUserId === uid && <Check size={12} className="ml-auto opacity-60" />}
              </button>
            ))}
          </div>
        )}
      </td>
      <td className="px-4 py-2.5 relative">
        <button
          onClick={() => {
            setRegionOpen(!regionOpen);
            setUserIdOpen(false);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs transition-colors w-full justify-between"
          style={{ color: REGION_COLORS[currentRegion] }}
        >
          <span className="flex items-center gap-1.5">
            <MapPin size={11} />
            {REGION_DISPLAY_NAMES[currentRegion]}
          </span>
          <ChevronDown size={12} className="opacity-60" />
        </button>
        {regionOpen && (
          <div className="absolute left-2 right-2 top-full mt-1 bg-[#0f1e36] border border-white/15 rounded-lg shadow-xl z-50 py-1">
            {regionOptions.map((rid) => (
              <button
                key={rid}
                onClick={() => {
                  onUpdate(currentUserId || 'user_A', rid);
                  setRegionOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 text-xs text-left transition-colors"
                style={{ color: REGION_COLORS[rid] }}
              >
                <MapPin size={11} />
                {REGION_DISPLAY_NAMES[rid]}
                {currentRegion === rid && <Check size={12} className="ml-auto opacity-60" />}
              </button>
            ))}
          </div>
        )}
      </td>
    </tr>
  );
}
