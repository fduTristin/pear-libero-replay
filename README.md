# PEAR · LIBERO 回放室

[打开交互回放](https://fdutristin.github.io/pear-libero-replay/) · [下载结果 CSV](summary.csv)

用 [PEAR](https://github.com/mit-han-lab/pear) 的 [LIBERO_only 权重](https://huggingface.co/mit-han-lab/Qwen3.8-27B-PEAR-LIBERO_only) 在 [LIBERO](https://github.com/Lifelong-Robot-Learning/LIBERO) 上做的独立小样本实验。四个套件各选任务 0，每个任务使用初始状态 0、1、2，按相同的初始图像和采样种子配对。

| 任务 | medium | xhigh |
| --- | ---: | ---: |
| Spatial | 0/3 | 3/3 |
| Object | 1/3 | 3/3 |
| Goal | 0/3 | 0/3 |
| Long | 0/3 | 2/3 |

每条轨迹最多 65,536 个上下文 token，包含图像及历史。medium 有 1 条、xhigh 有 4 条因此截断，计为未成功。仿真状态连续保留，控制器与判定沿用 PEAR。运行时与其他任务共享 GPU，计时包括等待与记录开销。结果仅适用于这 12 对样本。

视频按真实采集时间播放。每条轨迹独立加载，包含双相机 WebM、模型生成内容、时间戳和工具日志。每轮的无损观测图在点开时加载。可用支持 WebM 的浏览器访问，或在仓库根目录运行 `python3 -m http.server 8767 --bind 127.0.0.1` 后打开 http://127.0.0.1:8767/ 。
