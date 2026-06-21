## 1. 架构设计

```mermaid
graph TB
    subgraph "前端 (React + TypeScript)"
        A["摄像头采集模块<br/>getUserMedia API"]
        B["MediaPipe Hands<br/>手部关键点检测"]
        C["静态手势识别<br/>几何算法分类器"]
        D["轨迹采集模块<br/>指尖坐标序列缓冲"]
        E["Canvas可视化层<br/>骨骼点/轨迹渲染"]
        F["PPT模拟控制器<br/>状态机 + 翻页动画"]
        G["WebSocket客户端<br/>ws 库"]
    end

    subgraph "后端 (Node.js + Express + TypeScript)"
        H["WebSocket服务器<br/>ws 库"]
        I["轨迹预处理<br/>归一化/重采样/平滑"]
        J["TensorFlow.js LSTM模型<br/>加载 model.json"]
        K["识别结果广播<br/>手势事件分发"]
    end

    subgraph "模型训练 (Python)"
        L["轨迹数据采集脚本"]
        M["Keras LSTM 模型训练"]
        N["tfjs.converters.save_keras_model<br/>转换为 TFJS 格式"]
    end

    A --> B
    B --> C
    B --> D
    C --> F
    D --> G
    G --> H
    H --> I
    I --> J
    J --> K
    K --> G
    G --> F
    L --> M
    M --> N
    N --> J
```

## 2. 技术说明
- 前端：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand
- 计算机视觉：@mediapipe/hands + @mediapipe/camera_utils + @mediapipe/drawing_utils
- 后端：Express@4 + TypeScript + ws (WebSocket) + @tensorflow/tfjs-node
- 机器学习：Python 3.10 + TensorFlow/Keras + NumPy（模型训练脚本单独提供）
- 初始化工具：vite-init (react-express-ts 模板)

## 3. 路由定义
| 路由 | 用途 |
|-------|---------|
| / | 主控制面板（摄像头 + PPT + 手势识别） |

## 4. API 定义（WebSocket 协议）

### 4.1 消息类型定义
```typescript
// 前端 -> 后端：发送手部轨迹数据
interface TrajectoryFrame {
  type: 'trajectory';
  points: Array<{ x: number; y: number; timestamp: number }>;
  isComplete: boolean;
}

// 后端 -> 前端：轨迹识别结果
interface GestureResult {
  type: 'gesture_result';
  gesture: 'circle' | 'triangle' | 'unknown';
  confidence: number;
  timestamp: number;
}

// 前端 -> 后端：静态手势直接广播
interface StaticGesture {
  type: 'static_gesture';
  gesture: 'fist' | 'open_palm' | 'point_up' | 'unknown';
  confidence: number;
}
```

### 4.2 静态手势识别算法（前端本地）
基于21个手部关键点的几何特征计算：
- **握拳 (fist)**：所有指尖点到掌心的距离 < 阈值，且手指关节弯曲角度 < 90°
- **张开手掌 (open_palm)**：所有指尖点到掌心的距离 > 阈值，且手指关节接近伸直
- **食指指天 (point_up)**：食指指尖Y坐标最小（最高），其他三指指尖靠近掌心，拇指外展

### 4.3 空间轨迹识别流程（后端）
1. 坐标归一化：将轨迹平移到原点，缩放到单位正方形
2. 重采样：使用线性插值将轨迹统一为 N=64 个等距点
3. 平滑处理：一维高斯滤波去除抖动噪声
4. LSTM 推理：输入形状 (1, 64, 2) → 输出 3 类概率 (circle/triangle/unknown)

## 5. 服务器架构图

```mermaid
graph LR
    A["WebSocket连接管理"] --> B["消息路由分发"]
    B --> C["轨迹数据缓冲区"]
    B --> D["静态手势转发"]
    C --> E["数据预处理流水线"]
    E --> F["TFJS LSTM 推理引擎"]
    F --> G["识别结果广播"]
    D --> G
```

## 6. 数据模型

### 6.1 手部关键点数据结构
```mermaid
classDiagram
    class HandLandmark {
        +Number x (0-1 归一化)
        +Number y (0-1 归一化)
        +Number z (相对深度)
    }
    class HandData {
        +HandLandmark[21] landmarks
        +Number handedness (左/右手)
        +Number timestamp
    }
    class TrajectoryPoint {
        +Number x
        +Number y
        +Number timestamp
    }
    class PPTState {
        +Number currentPage
        +Number totalPages
        +Boolean isFullscreen
        +String mode (normal/directory/home)
    }
```

### 6.2 项目目录结构
```
a78/
├── api/                          # 后端 Node.js
│   ├── index.ts                  # Express + WS 服务器入口
│   ├── services/
│   │   ├── trajectoryProcessor.ts  # 轨迹预处理
│   │   └── gestureRecognizer.ts    # TFJS 模型加载与推理
│   └── models/
│       └── tfjs/                   # TFJS LSTM 模型文件
│           ├── model.json
│           └── group1-shard1of1.bin
├── src/                          # 前端 React
│   ├── components/
│   │   ├── CameraFeed.tsx          # 摄像头视频组件
│   │   ├── HandOverlay.tsx         # 手部关键点 Canvas 叠加层
│   │   ├── TrajectoryCanvas.tsx    # 轨迹绘制画布
│   │   ├── GestureIndicator.tsx    # 手势识别结果展示
│   │   ├── PPTSimulator.tsx        # PPT 模拟演示面板
│   │   └── StatusBar.tsx           # 系统状态栏
│   ├── hooks/
│   │   ├── useHandTracking.ts      # MediaPipe Hands 封装
│   │   ├── useStaticGesture.ts     # 静态手势识别逻辑
│   │   ├── useTrajectory.ts        # 轨迹采集逻辑
│   │   └── useWebSocket.ts         # WebSocket 连接管理
│   ├── utils/
│   │   ├── gestureMath.ts          # 手势几何计算工具
│   │   └── constants.ts            # 常量与阈值配置
│   ├── store/
│   │   └── useAppStore.ts          # Zustand 全局状态
│   ├── pages/
│   │   └── Home.tsx                # 主控制面板页面
│   ├── App.tsx
│   └── main.tsx
├── python/                        # Python 模型训练
│   ├── collect_data.py             # 轨迹数据采集
│   ├── train_lstm.py               # LSTM 模型训练
│   └── convert_tfjs.py             # 转换为 TFJS 格式
└── shared/
    └── types.ts                    # 前后端共享类型定义
```
