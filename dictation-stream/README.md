# 实时听写音频流

用于把单声道 Float32 音频样本按顺序交给识别引擎。16 kHz 下，每 1600 个样本构成 100 毫秒音频。模块处理预览替换、尾帧、取消、推理失败和积压上限。

调用 liveDictation(api, id, convert, preview, failed) 得到 push、finish 和 cancel。调用方提供采集与识别服务，api.voiceStream(id, op, data) 支持 start、push、finish、cancel。push 接收 Float32Array 并返回供界面显示的音量。结束时等待 finish() 取得最终文本和错误列表。

在 Node.js 24 下，从仓库根目录运行 `node --test dictation-stream/live-dictation.test.mjs`。测试用虚构返回值模拟识别服务。

[MIT 许可证](LICENSE)
