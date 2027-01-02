# 工程宝语音模型与运行库

| 安装对象 | 来源及许可 | 发行处理 |
|---|---|---|
| X-ASR 480 ms 中英流式 INT8 模型 | GilgameshWind/X-ASR-zh-en 模型卡标注 Apache-2.0。k2 官方部署文档将该模型指向 Gilgamesh-J/X-ASR，使用 2026-06-05 的 sherpa-onnx 发布包 | 从上游按需下载，校验整包及选用文件，保留上游版权与 Apache 原文。再分发时保留适用的 NOTICE，标明自身修改 |
| X-ASR Windows 运行库 | npm 的 sherpa-onnx-win-x64 2.0.4 元数据为 Apache-2.0，所带 ONNX Runtime 的项目许可证为 MIT | 附两份原始许可证。额外镜像 DLL 前须核对该二进制版本所附的第三方 notices |
| Whisper 权重 | OpenAI 将模型权重和代码按 MIT 发布。工程宝从 ggerganov/whisper.cpp 模型库使用转换后的 base、small、medium（版本 c521a4b02f422512d734391fdf08bb08c0862f68）及 large-v3-turbo（5359861c739e955e79d9a303bcbc70fb988958b1） | 使用原下载地址与各自摘要，保留 OpenAI 的 MIT 版权声明 |
| Whisper CPU 程序 | ggml-org/whisper.cpp 为 MIT。安装器可选择含摘要的官方发布，固定回退版本 b5907 | 原包解压，保留随包声明，另附 whisper.cpp 许可证 |
| 可选 CUDA 程序 | 工程宝固定引用 b5907 的 CUDA 12.4.0 x64 构建。CUDA 运行库受 NVIDIA 对应版本许可及可再分发组件清单约束 | 目前走上游下载。本次没有审定每个 NVIDIA DLL 的镜像分发资格 |

从 beta.6 起，安装器将许可副本写入对应语音组件的 licenses 目录。公开发布仓库仅收录来源说明。本次 MIT 源码许可仅覆盖各自目录内的工程宝代码。

**上游依据**

- [X-ASR 作者模型卡](https://huggingface.co/GilgameshWind/X-ASR-zh-en) 与 [项目许可证](https://github.com/Gilgamesh-J/X-ASR/blob/main/LICENSE)
- [sherpa 的 X-ASR 部署说明及包名](https://github.com/k2-fsa/sherpa/blob/master/docs/source/onnx/x-asr/index.rst)、[npm 固定版本元数据](https://registry.npmjs.org/sherpa-onnx-win-x64/2.0.4)、[ONNX Runtime 许可证](https://github.com/microsoft/onnxruntime/blob/main/LICENSE)
- [Whisper 权重与代码许可](https://github.com/openai/whisper#license)、[GGML 模型卡](https://huggingface.co/ggerganov/whisper.cpp/blob/c521a4b02f422512d734391fdf08bb08c0862f68/README.md)、[whisper.cpp b5907 许可证](https://github.com/ggml-org/whisper.cpp/blob/b5907/LICENSE)
- [Apache 2.0 第 4 节再分发条件](https://www.apache.org/licenses/LICENSE-2.0)、[CUDA 12.4 许可及补充条款](https://docs.nvidia.com/cuda/archive/12.4.0/eula/index.html)
