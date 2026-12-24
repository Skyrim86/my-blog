## 概述

到目前为止，我们一直使用普通最小二乘（ordinary least squares）来估计回归直线。然而，数据的某些方面，例如非恒定方差（nonconstant variance）或离群值（outliers），可能需要另一种方法来估计回归直线。本课介绍一些可用于估计回归直线的其他方法。为了帮助本课的讨论，回想一下，普通最小二乘估计为

$$\begin{align*} \hat{\beta}_{\textrm{OLS}}&=\arg\min_{\beta}\sum_{i=1}^{n}\epsilon_{i}^{2} \\ &=(\textbf{X}^{\textrm{T}}\textbf{X})^{-1}\textbf{X}^{\textrm{T}}\textbf{Y} \end{align*}$$

由于后续要介绍其他估计量，这里把普通最小二乘估计写作 $\hat{\beta}_{\textrm{OLS}}$，而不是 **b**。

### 学习目标

学完本课，你应该能够：

- 解释加权最小二乘（weighted least squares）背后的思想。
- 将加权最小二乘应用于具有非恒定方差的回归示例。
- 理解稳健回归方法（robust regression methods）背后的目的。

## T.1.1 - 稳健回归方法

> **注意！** 第 13.3–13.6 节的材料比前面各课的技术性明显更强。它是对这一进阶主题的入门介绍；鉴于材料的技术性，在本课程的语境下可以把这部分视为选读内容。

{{< reader-block "Note" "译者注" >}}
源页此处写作“Sections 13.3-13.6”，但本课程的第 13 课只有 13.1（加权最小二乘）和 13.2（逻辑回归）两节，并无 13.3–13.6 节；本页正文即 T.1.1–T.1.3 的进阶专题内容。本译本照源保留原节号，未擅自改写。
{{< /reader-block >}}

当所有回归假设都成立时，线性回归的普通最小二乘估计是最优的。当其中某些假设不成立时，最小二乘回归可能表现得很差。残差诊断（residual diagnostics）可以指导你找到假设在何处失效，但它可能耗时，而且有时对未经训练的人来说难以判读。**稳健回归（robust regression）** 方法通过要求更宽松的假设，为最小二乘回归提供了一种替代方案。这些方法试图减弱离群观测的影响，以便对大多数数据提供更好的拟合。

离群值往往通过获得远远超过其应得的“权重”，把最小二乘拟合过多地拉向自己的方向。通常，在一个有 *n* 个观测的数据集中，你会预期每个观测所附的权重平均为 1/*n*。然而，离群值可能获得大得多的权重，从而导致回归系数的估计被扭曲。这种扭曲会使离群值难以识别，因为它们的残差比本来应有的值（若不存在这种扭曲）要小得多。正如我们已经看到的，当预测变量的个数较少时，可以用散点图来评估离群值。然而，增加的预测变量所带来的复杂性，可能使离群值在这些散点图中隐藏起来。稳健回归会降低离群值的影响权重，使其残差变大，从而更容易识别。

对于我们要介绍的第一种稳健回归方法，假设有一个大小为 *n* 的数据集，使得

$$\begin{align*} y_{i}&=\textbf{x}_{i}^{\textrm{T}}\beta+\epsilon_{i} \\ \Rightarrow\epsilon_{i}(\beta)&=y_{i}-\textbf{x}_{i}^{\textrm{T}}\beta, \end{align*}$$

其中 $i=1,\ldots,n$。这里我们把误差项改写为 $\epsilon_{i}(\beta)$，以体现误差项对回归系数的依赖性。普通最小二乘有时也被称为 $L_{2}$ 范数回归，因为它最小化残差的 $L_{2}$ 范数（即残差的平方）。因此，残差大的观测（以及残差平方大的观测）会把最小二乘拟合更多地拉向那个方向。另一种选择是使用有时所说的**最小绝对偏差（least absolute deviation）** （或 $L_{1}$ 范数回归），它最小化残差的 $L_{1}$ 范数（即残差的绝对值）。形式化地定义，最小绝对偏差估计量为

$$\begin{equation*} \hat{\beta}_{\textrm{LAD}}=\arg\min_{\beta}\sum_{i=1}^{n}|\epsilon_{i}(\beta)|, \end{equation*}$$

这反过来又最小化了残差的绝对值（即 $|r_{i}|$）。

另一种相当常见的稳健回归方法属于一类称为 ***M*-估计量（M-estimators）** 的估计量（此外还有相关的类别，例如 *R*-估计量（R-estimators）和 *S*-估计量（S-estimators），我们不会探讨它们的性质）。*M*-估计量试图最小化一个选定的、作用于残差的函数 $\rho(\cdot)$ 之和。形式化地定义，*M*-估计量由下式给出：

$$\begin{equation*} \hat{\beta}_{\textrm{M}}=\arg\min _{\beta}\sum_{i=1}^{n}\rho(\epsilon_{i}(\beta)). \end{equation*}$$

这里的 *M* 代表“最大似然（maximum likelihood）”，因为 $\rho(\cdot)$ 与某个适当假定的残差分布所对应的似然函数有关。注意，如果假定正态性，那么 $\rho(z)=\frac{1}{2}z^{2}$ 就会得到普通最小二乘估计。

有些 *M*-估计量受到残差尺度（scale）的影响，因此使用的是 *M*-估计量的尺度不变（scale-invariant）版本：

$$\begin{equation*} \hat{\beta}_{\textrm{M}}=\arg\min_{\beta}\sum_{i=1}^{n}\rho\biggl(\frac{\epsilon_{i}(\beta)}{\tau}\biggr), \end{equation*}$$

其中 $\tau$ 是尺度的一种度量。$\tau$ 的一个估计由下式给出：

$$\begin{equation*} \hat{\tau}=\frac{\textrm{med}_{i}|r_{i}-\tilde{r}|}{0.6745}, \end{equation*}$$

其中 $\tilde{r}$ 是残差的中位数。上述最小化主要通过两个步骤来完成：

1. 令 $\frac{\partial\rho}{\partial\beta_{j}}=0$（对每个 $j=0,1,\ldots,p-1$），由此得到一组 *p* 个非线性方程

   $$\begin{equation*} \sum_{i=1}^{n}x_{i,j}\psi\biggl(\dfrac{\epsilon_{i}}{\tau}\biggr)=0, \end{equation*}$$

   其中 $\psi(\cdot)=\rho'(\cdot)$。$\psi(\cdot)$ 称为**影响函数（influence function）** 。

2. 一种称为**迭代重加权最小二乘（iteratively reweighted least squares，IRLS）** 的数值方法（在第 13.1 节中提及）用于迭代地估计加权最小二乘估计，直到满足某个停止准则。具体来说，对于迭代 $t=0,1,\ldots$

$$\begin{equation*} \hat{\beta}^{(t+1)}=(\textbf{X}^{\textrm{T}}(\textbf{W}^{-1})^{(t)}\textbf{X})^{-1}\textbf{X}^{\textrm{T}}(\textbf{W}^{-1})^{(t)}\textbf{y}, \end{equation*}$$

其中 $(\textbf{W}^{-1})^{(t)}=\textrm{diag}(w_{1}^{(t)},\ldots,w_{n}^{(t)})$，使得

$$w_{i}^{(t)}=\begin{cases}\dfrac{\psi((y_{i}-\textbf{x}_{i}^{\textrm{t}}\beta^{(t)})/\hat{\tau}^{(t)})}{(y_{i}\textbf{x}_{i}^{\textrm{t}}\beta^{(t)})/\hat{\tau}^{(t)}}, & \text{if } y_{i}\neq\textbf{x}_{i}^{\textrm{T}}\beta^{(t)}; \\ 1, & \text{if } y_{i}=\textbf{x}_{i}^{\textrm{T}}\beta^{(t)}. \end{cases}$$

{{< reader-block "Note" "译者注" >}}
源式分母为 $(y_{i}\textbf{x}_{i}^{\textrm{t}}\beta^{(t)})/\hat{\tau}^{(t)}$，与同一式分子括号中的残差相比缺少减号；按残差定义 $\epsilon_{i}(\beta)=y_{i}-\textbf{x}_{i}^{\textrm{T}}\beta$ 以及该式自身对 $y_{i}\neq\textbf{x}_{i}^{\textrm{T}}\beta^{(t)}$ 的分支条件，分母应为 $(y_{i}-\textbf{x}_{i}^{\textrm{T}}\beta^{(t)})/\hat{\tau}^{(t)}$。另外，源式分子和分母中误写作小写的 $\textrm{t}$，按转置记号应为 $\textrm{T}$。正文照源保留原式，未静默改动。
{{< /reader-block >}}

在 *M*-估计中选用的三种常用函数如下：

> **Andrews 正弦法（Andrews’ Sine）**
>
> $$\begin{align*}\rho(z)&=\begin{cases}c[1-\cos(z/c)], & \text{if } |z|<\pi c;\\ 2c, & \text{if } |z|\geq\pi c \end{cases} \\ \psi(z)&=\begin{cases} \sin(z/c), & \text{if } |z|<\pi c; \\ 0, & \text{if } |z|\geq\pi c \end{cases} \\ w(z)&=\begin{cases} \frac{\sin(z/c)}{z/c}, & \text{if } |z|<\pi c; \\ 0, & \text{if } |z|\geq\pi c, \end{cases} \end{align*}$$

> **Huber 方法（Huber’s Method）**
>
> $$\begin{align*} \rho(z)&=\begin{cases} z^{2}, & \text{if } |z|<c; \\  |2z|c-c^{2}, & \text{if } |z|\geq c \end{cases}  \\ \psi(z)&=\begin{cases} z, & \text{if } |z|<c; \\  c[\textrm{sgn}(z)], & \text{if } |z|\geq c \end{cases}  \\ w(z)&=\begin{cases} 1, & \text{if } |z|< c; \\ c/|z|. & \text{if } |z|\geq c, \end{cases} \end{align*}$$

> **Tukey 双权法（Tukey’s Biweight）**
>
> $$\begin{align*} \rho(z)&= \begin{cases} \frac{c^{2}}{3}\biggl\{1-(1-(\frac{z}{c})^{2})^{3}\biggr\}, & \text{if } |z|<c; \\ 2c, & \text{if } |z|\geq c \end{cases} \\ \psi(z)&= \begin{cases} z[1-(\frac{z}{c})^{2}]^{2}, & \text{if } |z|<c; \\  0, & \text{if } |z|\geq c \end{cases}  \\ w(z)&= \begin{cases} [1-(\frac{z}{c})^{2}]^{2}, & \text{if } |z|<c; \\  0, & \text{if } |z|\geq c, \end{cases} \end{align*}$$

{{< reader-block "Note" "译者注" >}}
源式 Tukey 双权 $\rho(z)$ 的第二分支在 $|z|\geq c$ 时写作 $2c$；然而第一分支在 $|z|=c$ 处给出 $c^{2}/3$，两支在边界处并不衔接。若要求 $\rho$ 在 $|z|\geq c$ 时是常数平台，其取值应与此边界值一致，即 $c^{2}/3$，而非 $2c$。本译本正文照源保留 $2c$，未改公式。

此外，正文写明 $\psi(\cdot)=\rho'(\cdot)$，但本页 Huber 与 Tukey 所印的 $\rho$ 求导后都是所印 $\psi$ 的 2 倍：Huber 在 $|z|<c$ 时 $\rho'(z)=2z$，外侧为 $2c\,\textrm{sgn}(z)$；Tukey 在 $|z|<c$ 时 $\rho'(z)=2z[1-(z/c)^{2}]^{2}$。Andrews 的 $\rho$ 与 $\psi$ 则一致。若取常见归一化，Huber 的 $\rho$ 内支为 $z^{2}/2$、外支为 $c|z|-c^{2}/2$，Tukey 为 $\frac{c^{2}}{6}\{1-[1-(z/c)^{2}]^{3}\}$（外侧 $c^{2}/6$），此时才有 $\psi=\rho'$。$\rho$ 相差正常数倍不改变 $\psi$ 与加权估计方程的解。原式照录。
{{< /reader-block >}}

### T1.1.1 - 稳健回归示例

#### 质量测量数据集

让我们来看一看前面讨论的三种稳健方法在[质量测量数据集（Quality Measure data set）](https://online.stat.psu.edu/stat501/Data_files/quality_measure.txt)上的应用。下表中给出了这些估计，供与普通最小二乘估计作比较。

对质量测量数据集，*M*-估计量与普通最小二乘估计量的比较（分析用 R 完成，因为 Minitab 不包含这些方法）：

| Method | $\boldsymbol{\beta_{0}}$ | *p*-value | $\boldsymbol{\beta_{1}}$ | *p*-value |
| --- | --- | --- | --- | --- |
| OLS | 29.2342 | 0.0276 | 0.5235 | 0.0045 |
| Andrew’s Sine | 29.0080 | 0.0177 | 0.5269 | 0.0024 |
| Huber’s Method | 29.5428 | 0.0204 | 0.5183 | 0.0036 |
| Tukey’s Biweight | 29.1399 | 0.0203 | 0.5248 | 0.0030 |

虽然这里没有太大的差别，但看起来 Andrews 正弦法给出的回归估计值最为显著。人们可能随后会希望进行残差诊断，并权衡使用这种方法相对于普通最小二乘的利弊（例如可解释性、假设等）。

## T.1.2 - 耐抗回归方法

接下来讨论的方法常常与稳健回归方法互换使用。然而，这两类方法之间存在一个细微差别，而文献中通常并未说明。稳健回归方法只试图减弱离群观测的影响，而**耐抗回归方法（resistant regression methods）** 使用的估计不受任何离群值影响（这来自**耐抗统计量（resistant statistics）** 的定义，即不受离群值影响的数据度量，例如中位数）。实现这一点最好通过对数据作**截尾（trimming）** ，即从数据取值范围的任一端（或两端）“截掉”极端值。

在讨论耐抗回归方法时，还有一个相关的术语。假设有一个数据集 $x_{1},x_{2},\ldots,x_{n}$。**次序统计量（order statistics）** 简单定义为按递增顺序排列的数据值，记作 $x_{(1)},x_{(2)},\ldots,x_{(n)}$。因此，该数据集的最小值和最大值分别是 $x_{(1)}$ 和 $x_{(n)}$。正如我们将看到的，这里给出的耐抗回归估计量都基于排序后的残差。

我们给出三种常用的耐抗回归方法：

> **最小分位数平方（least quantile of squares）** 方法最小化排序残差的平方（之所以这样选择，大概是因为它最能代表数据预计所在的位置），其形式化定义为
>
> $$\begin{equation*} \hat{\beta}_{\textrm{LQS}}=\arg\min_{\beta}\epsilon_{(\nu)}^{2}(\beta), \end{equation*}$$
>
> 其中 $\nu=P*n$ 是经验数据的第 $P^{\textrm{th}}$ 百分位数（即 $0\lt P\leq 1$）（如果 $\nu$ 不是整数，就指定 $\nu$ 为下一个更大的整数或下一个更小的整数）。最小分位数平方方法的一个特例是 *p* = 0.5（即中位数），它称为**最小中位数平方（least median of squares）** 方法（其估计量常写作 $\hat{\beta}_{\textrm{LMS}}$）。

{{< reader-block "Note" "译者注" >}}
该段公式与前文定义使用大写 $P$，而此处写“$p = 0.5$”（源文如此）；按上下文，此处的 $p$ 即前面定义中的 $P$。正文照源保留原字母的大小写。
{{< /reader-block >}}

> **最小截尾平方和（least trimmed sum of squares）** 方法最小化 $h$ 个最小的残差平方之和，其形式化定义为
>
> $$\begin{equation*} \hat{\beta}_{\textrm{LTS}}=\arg\min_{\beta}\sum_{i=1}^{h}\epsilon_{(i)}^{2}(\beta), \end{equation*}$$
>
> 其中 $h\leq n$。如果 *h* = *n*，那么你就得到 $\hat{\beta}_{\textrm{OLS}}$。

> **最小截尾绝对偏差和（least trimmed sum of absolute deviations）** 方法最小化 *h* 个最小的残差绝对值之和，其形式化定义为
>
> $$\begin{equation*} \hat{\beta}_{\textrm{LTA}}=\arg\min_{\beta}\sum_{i=1}^{h}|\epsilon(\beta)|_{(i)}, \end{equation*}$$
>
> 其中同样有 $h\leq n$。如果 *h* = *n*，那么你就得到 $\hat{\beta}_{\textrm{LAD}}$。

那么，在稳健回归或耐抗回归中，我们该使用哪一种方法呢？为了指导你的决策过程，你需要同时考虑某种方法理论上的优点以及你所拥有的数据类型。这些方法经常被提及的理论方面包括它们的崩溃值（breakdown values）和总体效率。**崩溃值**衡量的是：一种估计方法在仍能保持对离群值稳健的前提下，所能承受的污染比例（由离群观测造成）。**效率（efficiency）** 是衡量一个估计量的方差相对于另一个估计量的指标（当这个方差小到它可能的最小值时，该估计量就被称为“最优（best）”）。例如，对于某些 *P*，最小分位数平方方法和最小截尾平方和方法具有相同的最大崩溃值；最小中位数平方方法效率较低；而最小截尾平方和方法与某些 *M*-估计量具有（渐近）相同的效率。至于你的数据，如果看起来有很多离群值，那么应当使用崩溃值高的方法。一个更可取的解决方案是为你的数据计算许多这类估计并比较它们的总体拟合，但这很可能在计算上非常昂贵。

## T.1.3 - 回归深度

我们已经讨论过对数据排序的概念（例如对残差排序）。我们展示过的涉及有序数据的应用，全都针对单变量数据集。然而，也有对多变量数据集进行排序的技术。**统计深度函数（statistical depth functions）** 提供了多变量观测由中心向外的排序，从而可以定义单变量次序统计量的合理类比。深度函数有很多，我们在这里不讨论。不过，统计深度的概念也用于回归情形。具体来说，有一个称为**回归深度（regression depth）** 的概念，它是稳健线性回归的一种质量度量。

从统计学上说，超平面（hyperplane）$\mathcal{H}$ 的回归深度是使 $\mathcal{H}$ 成为一个**非拟合（nonfit）** 所需改变符号的残差的最小个数。这个定义还具有一些方便的统计性质，例如在仿射变换（affine transformations）下不变，我们不再详细讨论。如果一个回归超平面可以在不穿过任何数据点的情况下旋转到水平（即平行于任一预测变量轴），则称该回归超平面为一个非拟合。（恰好位于超平面上的点，我们算作“穿过”。）非拟合是一种非常差的回归超平面，因为它在组合意义上等价于一个水平超平面，而水平超平面假定预测变量与响应变量之间没有关系。一个超平面（比如 $\mathcal{L}$）的回归深度，是使 $\mathcal{H}$ 变为非拟合所需移除的最少点数。例如，考虑下图中的数据。

{{< reader-figure src="stat501-topic1-regression-depth.png" alt="回归深度示例散点图：3 个红色点、7 个黑色点、黑色回归线与蓝色虚线水平线" caption="回归深度示例散点图：3 个红色点、7 个黑色点、黑色回归线与蓝色虚线水平线" >}}

移除红色圆圈中的点，并把回归线旋转到水平（即蓝色虚线），即可说明黑色直线具有回归深度 3。回归深度高的超平面在一般误差模型下表现良好，包括偏斜分布或具有异方差误差的分布。

{{< reader-block "Note" "译者注" >}}
本段先说“一个超平面（比如 $\mathcal{L}$）”，随后又把该超平面写作 $\mathcal{H}$（源文如此）；按上下文，二者指同一个超平面。正文保留原符号。
{{< /reader-block >}}

*p* 维中 *n* 个点的回归深度以 $\lceil n/(p+1)\rceil$ 为上界，其中 *p* 是变量个数（即响应变量的个数加上预测变量的个数）。换句话说，存在这样的点集：没有任何超平面的回归深度大于这个界。对于上图所示的简单线性回归例子，这意味着总存在一条回归深度至少为 $\lceil n/3\rceil$ 的直线。

当面对离群值时，你可能需要为你的数据考虑其他回归直线或超平面。其中一些回归可能是有偏的，或者偏离了传统的普通最小二乘直线。在这类情况下，回归深度可以帮助提供一个度量，用来衡量哪条拟合直线最能捕捉由离群值造成的影响。
