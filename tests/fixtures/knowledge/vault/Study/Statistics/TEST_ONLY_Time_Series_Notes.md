---
title: "【测试数据】时间序列学习笔记（仅用于自动化测试，不是用户的学习成果）"
slug: test-only-time-series-notes
subject: math
branch: 统计学
course: "TEST DATA · 时间序列分析"
topic: 平稳过程
demo: true
publish: true
---

> 测试数据说明：本篇笔记只用于验证个人知识库的收录、改名、删除、歧义与弹卡流程，不代表用户已学习或已确认的知识。正式知识库不得保留其中任何内容。

> [!definition] 自相关函数
> 对弱平稳序列 $\{X_t\}$，二阶矩存在且不随时间变化时，滞后 $k$ 的自相关函数定义为 $\rho(k)=\operatorname{Corr}(X_t,X_{t+k})=\gamma(k)/\gamma(0)$，其中 $\gamma(k)$ 为自协方差函数。它只依赖滞后 $k$，不依赖时间起点。

> [!definition] 偏自相关函数
> 偏自相关函数度量剔除中间滞后 $X_{t-1},\dots,X_{t-k+1}$ 的线性影响后，$X_t$ 与 $X_{t-k}$ 之间剩余的线性相关；它可由 Yule–Walker 方程或投影系数定义。

> [!model] 自回归模型
> $p$ 阶自回归模型记作 AR($p$)：$X_t=c+\sum_{i=1}^{p}\phi_i X_{t-i}+\varepsilon_t$，其中 $\{\varepsilon_t\}$ 为白噪声。平稳性取决于自回归特征多项式的根都在单位圆外。

> [!model] 移动平均模型
> $q$ 阶移动平均模型记作 MA($q$)：$X_t=\mu+\sum_{j=1}^{q}\theta_j\varepsilon_{t-j}+\varepsilon_t$。有限阶 MA 只要误差项为白噪声就平稳，可逆性取决于移动平均特征多项式的根。

> [!definition] 平稳序列
> 这里放一个与讲义术语相近的普通词，仅用于验证歧义保护：若自相关函数与偏自相关函数等二阶特征不随时间平移改变，则称序列为弱平稳（宽平稳）。
