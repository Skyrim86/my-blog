## 概述

回顾一下，建立线性回归模型时的假设之一是误差相互独立。本节讨论处理相关误差的方法。特别地，这种相关性通常是因为存在时间成分而出现的。随时间相关的误差项称为**自相关（autocorrelated）** 或**序列相关（serially correlated）** 。当误差项自相关时，使用普通最小二乘（ordinary least squares）会引发一些问题。这些问题包括：

- 估计的回归系数仍然无偏，但不再具有最小方差性质。
- MSE 可能严重低估误差的真实方差。
- 回归系数的标准误可能严重低估估计的回归系数的真实标准差。
- 统计区间和推断程序不再严格适用。

我们还会考虑另一种情形：数据集带有一个影响分析的时间成分。

### 学习目标

学完本课，你应该能够：

1. 对时间序列数据应用自回归模型。
2. 解释偏自相关函数。
3. 理解带有自回归误差的回归。
4. 检验回归误差的一阶自相关。
5. 应用变换方法来处理自回归误差。
6. 使用带有自回归误差的回归进行预测。
7. 理解进阶时间序列方法背后的用意。

## T.2.1 - 自回归模型

**时间序列（time series）** 是对同一个（或几个）变量在不同时间所做的一系列测量。通常，这些测量是在等间隔的时间点上进行的——例如每月或每年。我们先考虑响应变量 *y* 本身被测量为一个时间序列的问题。举例来说，*y* 可以是全球温度的一个度量，每年观测一次。为了强调这些值是随时间测得的，我们使用“*t*”而不是通常的“*i*”作为下标；也就是说，$y_t$ 表示在时间期间 $t$ 测得的 $y$。

**自回归模型（autoregressive model）** 是指把时间序列中的某个值对其自身的先前值进行回归。例如，把 $y_{t}$ 对 $y_{t-1}$ 回归：

$$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}y_{t-1}+\epsilon_{t}. \end{equation*}$$

在这个回归模型中，前一个时间期间的响应变量变成了预测变量，而误差则具有简单线性回归模型中我们通常对误差所作的假设。自回归的**阶（order）** 是序列中用来预测当前时刻取值的、紧邻的前期值的个数。因此，上述模型是一个一阶自回归，记作 AR(1)。

如果我们想用前两年（$y_{t-1},y_{t-2}$）的全球温度测量值来预测今年（$y_{t}$）的 $y$，那么所用的自回归模型就是：

$$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}y_{t-1}+\beta_{2}y_{t-2}+\epsilon_{t}. \end{equation*}$$

该模型是一个二阶自回归，记作 AR(2)，因为时刻 $t$ 的值是由时刻 $t-1$ 和 $t-2$ 的值预测的。更一般地，$k^{\textrm{th}}$ 阶自回归记作 AR(*k*)；它是一个多元线性回归，其中序列在任意时刻 *t* 的取值是时刻 $t-1,t-2,\ldots,t-k$ 的取值的（线性）函数。

### 自相关与偏自相关

时间序列中两个值之间的相关系数称为**自相关函数（autocorrelation function，ACF）** 。例如，时间序列 $y_t$ 的 ACF 为：

$$\begin{equation*} \mathrm{Corr}(y_{t},y_{t-k}). \end{equation*}$$

这里的 *k* 是被考虑的时间间隔，称为**滞后（lag）** 。**滞后 1（lag 1）** 自相关（即上式中 *k* = 1）是相隔一个时间期间的两个值之间的相关。更一般地，**滞后 *k*（lag *k*）** 自相关是相隔 *k* 个时间期间的值之间的相关。

ACF 是衡量时刻 *t* 的观测与先前时刻的观测之间线性关系的一种方式。如果假定 AR(*k*) 模型，那么我们可能只想度量 $y_{t}$ 与 $y_{t-k}$ 之间的关联，并滤除介于两者之间的随机变量（即 $y_{t-1},y_{t-2},\ldots,y_{t-(k-1 )}$）的线性影响，这需要对时间序列进行变换。随后，通过计算变换后时间序列的相关，我们得到**偏自相关函数（partial autocorrelation function，PACF）** 。

PACF 在识别自回归模型的阶数时最有用。具体而言，与 0 显著不同的样本偏自相关表明，$y$ 的滞后项是 $y_{t}$ 的有用预测变量。为帮助区分 ACF 与 PACF，可以把它们类比为前面讨论过的 $R^{2}$ 值与偏 $R^{2}$ 值。

评估自回归模型滞后阶数的图形方法包括观察 ACF 和 PACF 值随滞后的变化。在 ACF 对滞后的图中，如果看到较大的 ACF 值和非随机模式，那么很可能这些值序列相关。在 PACF 对滞后的图中，模式通常看起来是随机的；但在某个给定滞后处出现较大的 PACF 值，就表明该滞后是自回归模型阶数的一个可能选择。重要的是，所选的阶数要合理。例如，假设你在过去两年中每天都测量血压，你可能会发现 AR(1) 或 AR(2) 模型适合对血压建模。然而，PACF 可能在滞后 17 处显示出一个较大的偏自相关值，但自回归模型取如此大的阶数很可能没有多大意义。

**例 1（Google 数据）** [Google Stock 数据集](https://online.stat.psu.edu/stat501/Data_files/google_stock.txt)包含 *n* = 105 个值，它们是一股 Google 股票从 2-7-2005 到 7-7-2005 的收盘价。我们将分析该数据集，以确定自回归模型的阶数。下图给出了股价随时间变化的图（Minitab：Stat > Time Series > Time Series Plot，Series 选择“price”，点击 Time/Scale 按钮，在 Time Scale 下点击“Stamp”，并选择“date”作为 Stamp 列）：

{{< reader-figure src="stat501-topic2-google-plot-01.png" alt="图 1：price 的时间序列图" caption="图 1：price 的时间序列图" >}}

相邻的值似乎彼此紧密跟随，这提示自回归模型可能是合适的。接下来我们看该数据的偏自相关图：

{{< reader-figure src="stat501-topic2-partial-autocorrelation-for-price.png" alt="图 2：Google 数据中 price 的偏自相关函数" caption="图 2：Google 数据中 price 的偏自相关函数" >}}

在 Minitab 中，选择 Stat > Time Series > Partial Autocorrelation 即可得到该图。这里我们注意到，在滞后 1 处有一个显著的尖峰，而随后各滞后的尖峰低得多。因此，对这份数据而言，AR(1) 模型很可能是可行的。

也可以为该图构造近似界限（如上图中红色直线所示），以帮助判断哪些值较大。近似的 $(1-\alpha)\times 100\%$ 显著性界限为 $\pm z_{1-\alpha/2}/\sqrt{n}$。落在任一条界限之外的值提示存在自回归过程。

接下来我们可以创建一个滞后 1 期的 price 变量，并考察 price 对这个滞后 1 期变量的散点图：

{{< reader-figure src="stat501-topic2-scatterplot-price-vs-lag1price.png" alt="图 3：Google 数据中 price 对 lag1price 的散点图" caption="图 3：Google 数据中 price 对 lag1price 的散点图" >}}

图中似乎存在一个中等程度的线性模式，这提示一阶自回归模型

$$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}y_{t-1}+\epsilon_{t} \end{equation*}$$

可能有用。

**例 2（Quake 数据）** 设 $y_t$ 表示全球每年发生的里氏震级大于 7 级的地震次数，数据覆盖 *n* = 100 年（[Earthquakes 数据](https://online.stat.psu.edu/stat501/Data_files/earthquakes.txt) 来自 [USGS 网站](http://earthquake.usgs.gov)）。下图给出了该数据集的时间序列图。

{{< reader-figure src="stat501-topic2-time-series-plot-of-quakes.png" alt="图 4：Earthquakes 数据的 Quakes 时间序列图" caption="图 4：Earthquakes 数据的 Quakes 时间序列图" >}}

下图给出了 PACF（偏自相关函数）图。由于滞后 1 和滞后 3 处有值得注意的偏自相关，可以把它解释为可能需要一个三阶自回归。

{{< reader-figure src="stat501-topic2-partial-autocorrelation-for-quakes.png" alt="图 5：Earthquake 数据的 quakes 偏自相关函数" caption="图 5：Earthquake 数据的 quakes 偏自相关函数" >}}

下一步是以地震次数为响应变量，以滞后 1、滞后 2 和滞后 3 期的 Quakes 为预测变量，做多元线性回归。（在 Minitab 中，我们使用 Stat >> Time Series >> Lag 来创建滞后变量。）在下面的结果中我们看到，lag3Quakes 预测变量在 0.05 水平上显著（而且 lag1Quakes 预测变量的 *p* 值也相对较小）。

**模型摘要**

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 3.85068 | 13.88% | 11.10% | 6.47% |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 6.45 | 1.79 | 3.61 | 0.000 |  |
| lag1Quakes | 0.164 | 0.101 | 1.63 | 0.106 | 1.07 |
| lag2Quakes | 0.071 | 0.101 | 0.70 | 0.484 | 1.12 |
| lag3Quakes | 0.2693 | 0.0978 | 2.75 | 0.007 | 1.09 |

**回归方程**

Quakes = 6.45 + 0.164 lag1Quakes + 0.071 lag2Quakes + 0.2693 lag3Quakes

---

## T.2.2 - 带自回归误差的回归

接下来，我们考虑 *y* 变量和 *x* 变量都按时间序列测量的情形。举例来说，*y* 可以是某条州际公路每月的交通事故数，*x* 可以是该州际公路每月的通行量，连续观测 120 个月。多元（时间序列）回归模型可以写成：

$$\begin{equation} y_{t}=\textbf{X}_{t}\beta+\epsilon_{t}. \end{equation}$$

在这种情形下经常出现的困难是，误差（$\epsilon_{t}$）之间可能相互相关。换言之，我们遇到了误差之间的**自相关（autocorrelation）** 或相依关系。

我们可以考虑这样的情形：某个特定时刻的误差与前一时刻的误差呈线性关系。也就是说，误差本身服从一个简单线性回归模型，可以写成

$$\begin{equation} \epsilon_{t}=\rho\epsilon_{t-1}+\omega_{t}. \end{equation}$$

这里，$|\rho|<1$ 称为**自相关参数（autocorrelation parameter）** ，而 $\omega_{t}$ 项是一个新的误差项，它服从我们对回归误差所作的通常假设：$\omega_{t}\sim_{iid}N(0,\sigma^{2})$。（这里“iid”代表“独立同分布”。）因此，这个模型说的是：时刻 *t* 的误差可以由时刻 *t* – 1 的误差的一部分加上某个新的扰动 $\omega_{t}$ 来预测。

我们对原始 *Y* 对 **X** 回归中 $\epsilon_{t}$ 误差所建立的模型，是一个**误差的自回归模型**；具体到本例，就是 AR(1)。误差可能具有自回归结构的原因之一是：时刻 *t* 的 *Y* 和 **X** 变量可能与时刻 *t* – 1 的 *Y* 和 **X** 测量值有关（而且很可能确实有关）。这些关系被吸收进了我们的多元线性回归模型的误差项，而该模型只联系同一时刻测得的 *Y* 与 **X**。请注意，误差的自回归模型违背了误差相互独立的假设，这给普通最小二乘估计 beta 系数带来了理论上的困难。当误差具有自回归结构时，有若干不同的方法可以估计 *Y* 对 **X** 关系的回归参数；后面我们将介绍其中的几种方法。

误差项 $\epsilon_{t}$ 仍具有均值 0 和常数方差：

$$\begin{align*} \mathrm{E}(\epsilon_{t})&=0 \\ \mathrm{Var}(\epsilon_{t})&=\frac{\sigma^{2}}{1-\rho^{2}}. \end{align*}$$

然而，相邻误差项之间的协方差（covariance，两个变量之间关系的一种度量）为：

$$\begin{equation*} \mathrm{Cov}(\epsilon_{t},\epsilon_{t-1})=\rho\biggl(\frac{\sigma^{2}}{1-\rho^{2}}\biggr), \end{equation*}$$

这意味着相邻误差项之间的相关系数（coefficient of correlation，两个变量之间关系的一种无单位度量）为：

$$\begin{equation*} \mathrm{Corr}(\epsilon_{t},\epsilon_{t-1})=\frac{\mathrm{Cov}(\epsilon_{t},\epsilon_{t-1})}{\sqrt{\mathrm{Var}(\epsilon_{t})\mathrm{Var}(\epsilon_{t-1})}}=\rho, \end{equation*}$$

这正是我们上面引入的自相关参数。

我们可以用偏自相关函数（PACF）图来帮助评估带自回归误差的回归模型中误差的适当滞后。具体而言，我们先对时间序列数据拟合一个多元线性回归模型并保存残差。然后可以查看残差的 PACF 对滞后的图。与 0 显著不同的大样本偏自相关，表明 $\epsilon$ 的滞后项可能是 $\epsilon_{t}$ 的有用预测变量。

## T.2.3 - 自相关的检验与补救措施

这里我们介绍一些处理误差自相关的正式检验和补救措施。

### Durbin-Watson 检验

我们通常假设误差项相互独立，除非有具体理由认为并非如此。通常，违背这一假设是因为观测的抽取方式存在已知的时间成分。评估是否存在相依性的最简单方法，是绘制残差对该观测的时间度量的散点图（前提是你已把数据按时间顺序排列）。如果数据相互独立，那么残差看起来应随机散布在 0 附近。然而，如果出现了明显的模式（尤其是周期性的模式），那么相依性很可能是个问题。

回顾一下，如果误差具有一阶自相关，那么误差被建模为：

$$\begin{equation*} \epsilon_{t}=\rho\epsilon _{t-1}+\omega_{t}, \end{equation*}$$

其中 $|\rho|<1$，且 $\omega_{t}\sim_{iid}N(0,\sigma^{2})$。如果我们怀疑误差具有一阶自相关，那么确实存在关于参数 $\rho$ 的正式检验。具体而言，**Durbin-Watson 检验（Durbin-Watson test）** 的设定如下：

$$\begin{align*} \nonumber H_{0}&\colon \rho=0 \\ \nonumber H_{A}&\colon \rho\neq 0. \end{align*}$$

因此，原假设 $\rho=0$ 意味着 $\epsilon_{t}=\omega_{t}$，即一个时期的误差项与前一时期的误差项不相关；而备择假设 $\rho\neq 0$ 意味着一个时期的误差项与前一时期的误差项正相关或负相关。研究者往往已经知道误差是正相关还是负相关。例如，油价（每桶美元）对汽油价格指数的回归，其误差必然是正相关的。当研究者对相关的方向已有线索时，Durbin-Watson 检验也支持单侧备择假设：负相关时用 $H_{A}\colon\rho< 0$，正相关时用 $H_{A}\colon\rho> 0$（如石油例子那样）。

对一个大小为 *n* 的数据集，Durbin-Watson 检验的检验统计量为：

$$\begin{equation*} D=\dfrac{\sum_{t=2}^{n}(e_{t}-e_{t-1})^{2}}{\sum_{t=1}^{n}e_{t}^{2}}, \end{equation*}$$

其中 $e_{t}=y_{t}-\hat{y}_{t}$ 是普通最小二乘拟合的残差。DW 检验统计量的取值从 0 到 4：0 到 2 之间的值表示正自相关，2 表示零自相关，2 到 4 之间的值表示负自相关。精确的临界值很难得到，但可以使用（针对某些显著性水平的）表格来做决定（例如，参见 [Durbin Watson 显著性表（Durbin Watson Significance Tables）](https://online.stat.psu.edu/stat501/assets/durbinwatson.pdf)上的表格，其中 N 表示样本量 n，$\Lambda$ 表示回归参数的个数 p）。这些表格分别给出下界和上界，称为 $d_{L}$ 和 $d_{U}$。在检验正自相关时，若 $D<d_{L}$ 则拒绝 $H_{0}$；若 $D>d_{U}$ 则不拒绝 $H_{0}$；若 $d_{L}\leq D\leq d_{U}$，则检验结果不确定。虽然出现不确定的检验结果并不理想，但有些程序使用精确和近似的方法来计算 *p* 值。这些方法需要对数据作某些假设，这里不予讨论。其中一种“精确”方法基于 beta 分布来获得 *p* 值。

为说明这一点，考虑 Kutner、Nachtsheim 和 Neter 的 *Applied Linear Regression Models*（第 4 版）第 489 页上的 [Blaisdell 公司](https://online.stat.psu.edu/stat501/Data_files/blaisdell.txt)例子。如果我们以 comsales（公司销售额，百万美元）为响应变量、indsales（行业销售额，百万美元）为预测变量拟合简单线性回归模型，并在 Regression 对话框中点击“Results”按钮、勾选“Durbin-Watson statistic”，就得到以下输出：

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | -1.455 | 0.214 | -6.79 | 0.000 |  |
| indsales | 0.17628 | 0.00144 | 122.02 | 0.000 | 1.00 |

Durbin-Watson Statistic = 0.734726

由于 Durbin-Watson 统计量的值在 0.01 显著性水平下低于下界（由 Durbin-Watson 检验界限表得到），有强证据表明误差项正相关。

### Ljung-Box Q 检验

**Ljung-Box Q 检验（Ljung-Box Q test）** （有时称为 **Portmanteau 检验（Portmanteau test）** ）用于检验随时间变化的观测是否随机且独立。具体而言，对给定的 *k*，它检验：

$$\begin{align*} \nonumber H_{0}&\colon \textrm{the autocorrelations up to lag} \ k \ \textrm{are all 0} \\ \nonumber H_{A}&\colon \textrm{the autocorrelations of one or more lags differ from 0}. \end{align*}$$

检验统计量计算为：

$$\begin{equation*} Q_{k}=n(n+2)\sum_{j=1}^{k}\dfrac{{r}^{2}_{j}}{n-j}, \end{equation*}$$

它近似服从 $\chi^{2}_{k}$ 分布。

为了说明该检验在 *k*=1 时如何运作，考虑上面的 Blaisdell 公司例子。如果我们保存以 comsales 为响应变量、indsales 为预测变量的简单线性回归模型的残差，然后求残差的自相关函数（选择 Stat > Time Series > Autocorrelation），就得到以下输出：

**自相关函数：RESI1**

| Lag | ACF | T | LBQ |
| --- | --- | --- | --- |
| 1 | 0.624005 | 2.80 | 9.08 |

Ljung-Box Q 检验统计量 9.08 对应的 $\chi^{2}_{1}$ *p* 值为 0.0026，因此有强证据表明滞后 1 的自相关不为零。

{{< reader-block "Note" "译者注" >}}
表中 ACF=0.624005 与同一行的 LBQ=9.08 不能按通常公式互相核对。用官方 `blaisdell.txt`（$n=20$）对 comsales 关于 indsales 的回归残差独立复算，得到滞后 1 自相关 $r_1\approx0.626005$；代入 $Q_1=20\times22\times r_1^{2}/19\approx9.075$（$p\approx0.00259\to0.0026$），与表中的 Q/p 相符。若直接以表中显示的 0.624005 代入，只得到 $Q\approx9.02$；故源表 ACF 值疑为转录或排印错误。Q=9.08 与 p=0.0026 保留，结论不变。
{{< /reader-block >}}

### 补救措施

当发现存在自相关误差项时，最早的补救措施之一应当是检查是否遗漏了某个关键预测变量。如果这样的预测变量无助于减小/消除误差项的自相关，那么可以对变量进行某些变换。我们讨论三种针对 AR(1) 误差设计的变换。文献中确实存在处理来自 AR(*k*) 过程的误差的方法，但它们在性质上要技术性得多。

### Cochrane-Orcutt 方法

我们讨论的三种变换方法中的第一种称为 **Cochrane-Orcutt 方法（Cochrane-Orcutt procedure）** ，它包含一个迭代过程（在确定需要 AR(1) 过程之后）：

1. 对下式中的 $\rho$ 进行估计：

   $$\begin{equation*} \epsilon_{t}=\rho\epsilon_{t-1}+\omega_{t} \end{equation*}$$

   为此作一次通过原点的回归。把这个估计记为 *r*。
2. 从多元回归模型

   $$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}x_{t,1}+\ldots+\beta_{p-1}x_{t,p-1}+\epsilon_{t} \end{equation*}$$

   出发，通过令 $y_{t}^{*}=y_{t}-ry_{t-1}$ 和 $x_{t,j}^{*}=x_{t,j}-rx_{t-1,j}$（$j=1,\ldots,p-1$）来变换变量。
3. 用普通最小二乘把 $y_{t}^{*}$ 对变换后的预测变量回归，得到估计 $\hat{\beta}_{0}^{*},\ldots,\hat{\beta}_{p-1}^{*}$。检查这次拟合的误差项，判断是否仍存在自相关（例如使用 Durbin-Watson 检验）。如果仍存在自相关，则迭代这一过程。如果自相关似乎已被纠正，就把估计变换回原始尺度：令 $\hat{\beta}_{0}=\hat{\beta}_{0}^{*}/(1-r)$ 且 $\hat{\beta}_{j}=\hat{\beta}_{j}^{*}$（$j=1,\ldots,p-1$）。注意只有截距参数需要变换。此外，原始尺度上回归估计的标准误也可以通过令 $\textrm{s.e.}(\hat{\beta}_{0})=\textrm{s.e.}(\hat{\beta}_{0}^{*})/(1-r)$ 以及 $\textrm{s.e.}(\hat{\beta}_{j})=\textrm{s.e.}(\hat{\beta}_{j}^{*})$（$j=1,\ldots,p-1$）得到。

{{< reader-block "Note" "译者注" >}}
原课把两个 `\begin{equation*}…\end{equation*}` 显示公式环境误包在行内数学定界符 `\(...\)` 中。本译本保留 TeX 内容，并把这两处按该环境本来的显示公式含义单独排为列表项中的公式块，以便排版和阅读。
{{< /reader-block >}}

为了说明 Cochrane-Orcutt 方法，仍考虑上面的 Blaisdell 公司例子：

1. 保存以 comsales 为响应变量、indsales 为预测变量的简单线性回归模型的残差 RESI1。
2. 使用 Minitab 的 Calculator 定义滞后残差变量 `lagRESI1 = LAG(RESI1,1)`。
3. 以 RESI1 为响应变量、lagRESI1 为预测变量，拟合**无截距**的简单线性回归模型。用 Storage 按钮保存系数。我们发现该回归的估计斜率为 0.631164，它就是自相关参数 $\rho$ 的估计。
4. 使用 Minitab 的 Calculator 定义变换后的响应变量 `Y_co = comsales-0.631164*LAG(comsales,1)`。
5. 使用 Minitab 的 Calculator 定义变换后的预测变量 `X_co = indsales-0.631164*LAG(indsales,1)`。
6. 以 Y_co 为响应变量、X_co 为预测变量拟合简单线性回归模型，得到以下输出：

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | -0.394 | 0.167 | -2.36 | 0.031 |  |
| X_co | 0.17376 | 0.00296 | 58.77 | 0.000 | 1.00 |

Durbin-Watson Statistic = 1.65025

- 由于 Durbin-Watson 统计量的值在 0.01 显著性水平下高于上界（由 Durbin-Watson 检验界限表得到），没有证据表明变换后变量模型中的误差项正相关。
- 变换截距参数：-0.394/(1-0.631164) = -1.068，及其标准误：0.167/(1-0.631164) = 0.453（斜率估计及其标准误不需要变换）。
- 原始变量的拟合回归函数为：预测的 comsales = -1.068 + 0.17376 indsales。

关于 Cochrane-Orcutt 方法需要注意的一点是，它并不总是奏效。这主要是因为，如果误差是正自相关的，那么 *r* 倾向于低估 $\rho$。当这种偏差严重时，它会严重削弱 Cochrane-Orcutt 方法的有效性。

### Hildreth-Lu 方法

**Hildreth-Lu 方法（Hildreth-Lu procedure）** 是估计 $\rho$ 的一种更直接的方法。在确定误差具有 AR(1) 结构之后，按以下步骤进行：

1. 选取一系列 $\rho$ 的候选值（大概是在评估误差模式之后认为合理的那些值）。
2. 对每个候选值，使用 Cochrane-Orcutt 方法中建立的变换，把 $y_{t}^{*}$ 对变换后的预测变量回归。保留每次回归的 SSE。
3. 选择使 SSE 最小的值作为 $\rho$ 的估计。

注意，这一方法类似于前面讨论过的 Box-Cox 变换，并且它不像 Cochrane-Orcutt 方法那样迭代。

为了说明 Hildreth-Lu 方法，仍考虑上面的 Blaisdell 公司例子：

1. 使用 Minitab 的 Calculator 定义变换后的响应变量 `Y_hl.1 = comsales-0.1*LAG(comsales,1)`。
2. 使用 Minitab 的 Calculator 定义变换后的预测变量 `X_hl.1 = indsales-0.1*LAG(indsales,1)`。
3. 以 Y_hl.1 为响应变量、X_hl.1 为预测变量拟合简单线性回归模型，并记录 SSE。
4. 对一系列 $\rho$ 的估计值重复步骤 1–3，找出 SSE 何时最小（在本例中，0.96 给出最小值）。
5. 该模型的输出为：

**方差分析**

| Source | DF | Adj SS | Adj Ms | F-Value | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 2.31988 | 2.31988 | 550.26 | 0.000 |
| X_h1.96 | 1 | 2.31988 | 2.31988 | 550.26 | 0.000 |
| Error | 17 | 0.07167 | 0.00422 |  |  |
| Total | 18 | 2.39155 |  |  |  |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 0.0712 | 0.0580 | 1.23 | 0.236 |  |
| X_h1.96 | 0.16045 | 0.00684 | 23.46 | 0.000 | 1.00 |

Durbin-Watson Statistic = 1.72544

- 由于 Durbin-Watson 统计量的值在 0.01 显著性水平下高于上界（由 Durbin-Watson 检验界限表得到），没有证据表明变换后变量模型中的误差项正相关。
- 变换截距参数：`0.0712/(1-0.96) = 1.78`，及其标准误：`0.0580/(1-0.96) = 1.45`（斜率估计及其标准误不需要变换）。
- 原始变量的拟合回归函数为：预测的 comsales = 1.78 + 0.16045 indsales。

### 一阶差分方法

由于对 AR(1) 误差而言 $\rho$ 常常很大（尤其是在经济数据中），许多人建议在前两种方法的变换模型中直接令 $\rho$ = 1。这一方法称为**一阶差分方法（first differences procedure）** ；它只是用通过原点的回归，把 $y_{t}^{*}=y_{t}-y_{t-1}$ 对 $x_{t,j}^{*}=x_{t,j}-x_{t-1,j}$（$j=1,\ldots,p-1$）回归。然后把这些回归的估计变换回去：令 $\hat{\beta}_{j}=\hat{\beta}_{j}^{*}$（$j=1,\ldots,p-1$）以及 $\hat{\beta}_{0}=\bar{y}-(\hat{\beta}_{1}\bar{x}_{1}+\ldots+\hat{\beta}_{p-1}\bar{x}_{p-1})$。

为了说明一阶差分方法，仍考虑上面的 Blaisdell 公司例子：

1. 使用 Minitab 的 Calculator 定义变换后的响应变量 `Y_fd = comsales-LAG(comsales,1)`。
2. 使用 Minitab 的 Calculator 定义变换后的预测变量 `X_fd = indsales-LAG(indsales,1)`。
3. 以 Y_fd 为响应变量、X_fd 为预测变量拟合简单线性回归模型，并用“Results”按钮选择 Durbin-Watson 统计量：Durbin-Watson Statistic = 1.74883
4. 由于该 Durbin-Watson 统计量的值在 0.01 显著性水平下高于上界（由 Durbin-Watson 检验界限表得到），没有证据表明变换后变量模型中的误差项相关。
5. 以 Y_fd 为响应变量、X_fd} 为预测变量，拟合**无截距**的简单线性回归模型。该模型的输出为：

{{< reader-block "Note" "译者注" >}}
源句 “predictor X_fd}” 在变量名之后多出一个右花括号，疑为排版残留；本译本照原样保留该 `X_fd}` 标记，并按原意译出句子。
{{< /reader-block >}}

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| X_fd | 0.16849 | 0.00510 | 33.06 | 0.000 | 1.00 |

- 使用 Stat > Basic Statistics > Display Descriptive Statistics 求出 comsales 和 indsales 的样本均值：

| Variable | N | N* | Mean | SE Mean | StDev | Minimum | Q1 | Median | Q3 | Maximum |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| comsales | 20 | 0 | 24.569 | 0.539 | 2.410 | 20.960 | 22.483 | 24.200 | 26.825 | 28.970 |
| indsales | 20 | 0 | 147.62 | 3.06 | 13.67 | 127.30 | 135.53 | 145.95 | 159.85 | 171.70 |

- 计算估计的截距参数：$\hat \beta_0 = 24.569 - 0.16849(147.62) = - 0.303$。
- 原始变量的拟合回归函数为：预测的 comsales = -0.303 + 0.16849 indsales。

### 预测问题

在计算带自回归误差的回归的预测时，把建模的误差结构作为我们过程的一部分来利用是很重要的。例如，对于 AR(1) 误差 $\epsilon_{t}=\rho\epsilon_{t-1}+\omega_{t}$，我们拟合的回归方程是

$$\begin{equation*} \hat{y}_{t}=b_{0}+b_{1}x_{t}, \end{equation*}$$

而时刻 $t$ 的 $y$ 的预测，记为 $F_{t}$，按下式计算：

$$\begin{equation*} F_{t}=\hat{y}_{t}+e_{t}=\hat{y}_{t}+re_{t-1}. \end{equation*}$$

于是，我们可以迭代地计算时刻 $t+1$ 的 $y$ 的预测，记为 $F_{t+1}$：

- 计算时间期间 *t* 的拟合值 $\hat{y}_{t}=b_{0}+b_{1}x_{t}$。
- 计算时间期间 *t* 的残差 $e_{t}=y_{t}-\hat{y}_{t}$。
- 计算时间期间 *t+1* 的拟合值 $\hat{y}_{t+1}=b_{0}+b_{1}x_{t+1}$。
- 计算时间期间 *t+1* 的预测 $F_{t+1}=\hat{y}_{t+1}+re_{t}$。
- 迭代。

为了说明 Cochrane-Orcutt 方法的预测，考虑上面的 Blaisdell 公司例子。假设我们想在第 21 期 indsales 预计为 175.3 百万美元时预测 comsales：

- 第 20 期的拟合值为 $\hat{y}_{20} = -1.068+0.17376(171.7)) = 28.767$。
- 第 20 期的残差为 $e_{20} = y_{20}-\hat{y}_{20} = 28.78 - 28.767 = 0.013$。
- 第 21 期的拟合值为 $\hat{y}_{21} = -1.068+0.17376(175.3)) = 29.392$。
- 第 21 期的预测为 $F_{21}=29.392+0.631164(0.013)=29.40$。

注意，当简单地使用滞后响应变量作为预测变量时，例如在一阶自回归模型

$$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}y_{t-1}+\epsilon_{t} \end{equation*}$$

中，并不需要这一过程。

## T.2.4 - 应用 Cochrane-Orcutt 方法的例子

**例 3（员工数据）** 下一个数据集给出了某金属制造商及其主要供应商之一在 5 年间每月的员工人数（单位：千人），因此 *n* = 60（[员工数据](https://online.stat.psu.edu/stat501/Data_files/employee.txt)）。实施了简单线性回归分析：

$$\begin{equation*} y_{t}=\beta_{0}+\beta_{1}x_{t}+\epsilon_{t}, \end{equation*}$$

其中 $y_{t}$ 和 $x_{t}$ 分别是时间期间 *t* 时金属制造商和供应商的员工人数。

金属制造商的员工人数对供应商员工人数的散点图（叠加了普通最小二乘回归线）如下面的图 (a) 所示。残差对 *t*（时间顺序）的散点图如图 (b) 所示。

{{< reader-figure src="stat501-topic2-15.4-plot-02.png" alt="图 6：制造商员工人数对供应商员工人数的散点图和残差图" caption="图 6：制造商员工人数对供应商员工人数的散点图和残差图" >}}

注意散点图中提示自相关误差的非随机趋势。估计的方程为 $y_{t}=2.85+0.12244x_{t}$，它在下方的摘要输出中给出：

**模型摘要**

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 1.58979 | 74.43% | 73.99% | 72.54% |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 2.85 | 3.30 | 0.86 | 0.392 |  |
| vendor | 0.12244 | 0.00942 | 12.99 | 0.000 | 1.00 |

**回归方程**

metal = 2.85 + 0.12244 vendor

下图给出了残差的 PACF 图，它帮助我们决定滞后值。（Minitab：先保存回归模型拟合的残差，然后选择 Stat > Time Series > Partial Autocorrelation，并把保存的残差用作“Series”。）

{{< reader-figure src="stat501-topic2-partial-autocorrelation-for-resi.png" alt="图 7：员工数据中 RESI 的偏自相关函数" caption="图 7：员工数据中 RESI 的偏自相关函数" >}}

特别地，看起来滞后应为 1，因为滞后 1 的偏自相关非常大，远远超出了红色直线所示的“5% 显著性界限”。（滞后 8、11 和 13 处的偏自相关只是略微超出界限；在分析的这一阶段，它们会导致模型过于复杂。）我们还可以得到序列相关的 Durbin-Watson 检验输出（Minitab：在 Regression 对话框中点击“Results”按钮并勾选“Durbin-Watson statistic”）： 

**Durbin-Watson 统计量**

Durbin-Watson Statistic = 0.359240

要找到该检验统计量的 *p* 值，我们需要查 Durbin-Watson 临界值表；在本例中，它给出的 *p* 值高度显著，约为 0。（一般而言，Durbin-Watson 统计量接近 0 提示显著的正自相关。）滞后 1 看起来是合适的。

既然我们决定使用 AR(1) 误差，就必须采用前面讨论过的某一种方法。具体而言，我们将使用 Cochrane-Orcutt 方法。首先，以上面模型的残差为响应变量、滞后 1 期残差为预测变量，拟合一个无截距的简单线性回归模型，得到斜率估计 *r* = 0.831385。

现在，变换为 $y_{t}^{*}=y_{t}-ry_{t-1}$ 和 $x_{t}^{*}=x_{t}-rx_{t-1}$。把 $y_{t}^{*}$ 对 $x_{t}^{*}$ 做简单线性回归。Cochrane-Orcutt 方法得到的回归估计为：

$$\begin{align*} \hat{\beta}_{1}^{*}&=0.0479=\hat{\beta}_{1} \\ \hat{\beta}_{0}^{*}&=4.876\Rightarrow\hat{\beta}_{0}=\frac{4.876}{1-0.831385}=28.918. \end{align*}$$

相应的标准误为：

$$\begin{align*} \mathrm{s.e.}(\hat{\beta}_{1}^{*})&=0.0130=\mathrm{s.e.}(\hat{\beta}_{1})\\ \mathrm{s.e.}(\hat{\beta}_{0}^{*})&=0.787\Rightarrow\mathrm{s.e.}(\hat{\beta}_{0})=\frac{0.787}{1-0.831385}=4.667. \end{align*}$$

注意，正确的标准误（来自 Cochrane-Orcutt 方法）大于原始数据上简单线性回归给出的错误值。当误差自相关时，如果使用普通最小二乘估计，标准误常常被低估。同样重要的是要注意，这种情况并不总是发生。标准误被低估是一个总体上的“平均而言”的倾向性问题。

**例 4（石油数据）** 这些数据是美国 82 个月的石油与天然气价格指数值（数据集已不再提供）。如下所示，两个变量之间的关系呈现很强的线性模式。

{{< reader-figure src="stat501-topic2-figure9-06.png" alt="图 8：gas 对 oil 的散点图" caption="图 8：gas 对 oil 的散点图" >}}

我们首先做简单线性回归。该分析的 Minitab 结果如下。

**系数**

| Predictor | Coef | SE Coef | T-Value | P-Value |
| --- | --- | --- | --- | --- |
| Constant | -31.349 | 5.219 | -6.01 | 0.000 |
| Oil | 1.17677 | 0.02305 | 51.05 | 0.000 |

**回归方程**

Gas = -31.3 + 1.18 Oil

按时间顺序排列的残差显示出一种相依模式（见下图）。

{{< reader-figure src="stat501-topic2-figure9-08.png" alt="图 9：残差对数据顺序的图" caption="图 9：残差对数据顺序的图" >}}

我们看到的那种缓慢的周期性模式，是因为残差倾向于在连续几个月里保持相同的代数符号。我们还使用 Stat >> Time Series >> Lag 创建了一列滞后 1 期的残差。残差与滞后残差之间的相关系数经计算为 0.829（它使用 Stat >> Basic Stats >> Correlation 计算，可以在上图的底部看到）。

因此，在存在自相关误差时，总体分析策略如下：

1. 做普通回归。识别模型中的困难（自相关误差）。
2. 利用线性回归中保存的残差，通过回归来估计误差模型 $\epsilon_t = \rho\epsilon_{t-1} + u_t$，其中 $u_t$ 独立同分布，均值为 0，方差为 $\sigma^{2}$。
3. 调整原始回归中的参数估计及其标准误。

##### 调整原始参数估计的方法（Cochrane-Orcutt 方法）

- 令 $\hat{\rho}$ 为普通回归残差中估计的滞后 1 自相关（在美国石油例子中，$\hat{\rho} = 0.829$）。
- 令 ${y^{*}}_t = y_t − \hat{\rho} y_{t-1}$。它将用作响应变量。
- 令 ${x^{*}}_t = x_t − \hat{\rho} x_{t-1}$。它将用作预测变量。
- 在 ${y^*}_t$ 与 ${x^*}_t$ 之间做一次“普通”回归。该模型应当具有与时间无关的残差。
- 该回归的样本斜率直接估计 $\beta_1$，即原始 *y* 与 *x* 之间关系的斜率。
- 原始模型 *y* 对 *x* 关系的截距的正确估计按下式计算：$\beta_0=\hat{\beta}_0^* / (1-\hat{\rho})$，其中 $\hat{\beta}_0$ 是用修改后的变量所做回归得到的样本截距。

回到美国石油数据，$\hat{\rho} = 0.829$，修改后的变量为 $\mathbf{ynew} = y_t − 0.829 y_{t-1}$ 和 $\mathbf{xnew} = x_t −0.829 x_{t-1}$。回归结果如下。

**系数**

| Predictor | Coef | SE Coef | T | P |
| --- | --- | --- | --- | --- |
| Constant | -1.412 | 2.529 | -0.56 | 0.578 |
| xnew | 1.08073 | 0.05960 | 18.13 | 0.000 |

#### 原始模型的参数估计

我们真正的目标是估计原始模型 $y_t = \beta_0 +\beta_1 x_t + \epsilon_t$。估计值来自刚才给出的结果。

$$\begin{aligned}\hat{\beta}_1&=1.08073\\ \hat{\beta}_0&=\dfrac{-1.412}{1-0.829}=-8.2573\end{aligned}$$

这些估计给出样本回归模型：

$$y_t = −8.257 + 1.08073 x_t + \epsilon_t$$

其中 $\epsilon_t = 0.829 \epsilon_{t-1} + u_t$，而 $u_t$ 独立同分布，均值为 0，方差为 $\sigma^{2}$。

##### 系数的正确标准误

- 斜率的正确标准误直接取自用修改后的变量所做的回归。
- 截距的正确标准误为 $\text{s.e. }\hat{\beta}_0=\dfrac{\text{s.e.}\hat{\beta}_0^*}{1-\hat{\rho}}$。

系数的正确与错误估计：

| Coefficient | Correct Estimate | Correct Standard Error |
| --- | --- | --- |
| Intercept | −1.412 / (1−0.829) = −8.2573 | 2.529 / (1−0.829) = 14.79 |
| Slope | 1.08073 | 0.05960 |
|  | Incorrect Estimate | Incorrect Standard Error |
| Intercept | -31.349 | 5.219 |
| Slope | 1.17677 | 0.02305 |

这张表把正确的标准误与基于普通回归的错误估计作了比较。“正确”估计来自本节笔记中的工作。错误估计来自上面报告的原始回归估计。注意这里的正确标准误大于错误值。当误差自相关时，如果使用普通最小二乘估计，标准误常常被低估。同样重要的是要注意，这种情况并不总是发生。标准误被高估是一个总体上的“平均而言”的倾向性问题。

{{< reader-block "Note" "译者注" >}}
源句此处写作 “Overestimation of the standard errors is an ‘on average’ tendency overall problem.”（“标准误被高估……”）。紧邻的前句说标准误常常被低估，句子本身也更像在说低估；原文疑为 “Underestimation” 之误。本译本正文照原文译为“高估”，保留原词并在此说明，读者可结合前后文判断。
{{< /reader-block >}}

##### 预测问题

在计算时间序列的预测时，把 $\epsilon_t = \rho \epsilon_{t-1} + u_t$ 作为过程的一部分加以利用很重要。在美国石油例子中，

$$F_t=\hat{y}_t + e_t = −8.257 + 1.08073 x_t + e_t = −8.257 + 1.08073 x_t + 0.829 e_{t-1}$$

$F_t$ 的值通过迭代计算：

- 计算 $\hat{y}_1= −8.257 + 1.08073x_1$ 和 $e_1=y_1-\hat{y}_1$。
- 计算 $\hat{y}_2= −8.257 + 1.08073x_2$，并在计算 $F_2 = \hat{y}_2 + 0.829e_1$ 时使用 $e_1$ 的值。
- 确定 $e_2=y_2-\hat{y}_2$。
- 计算 $\hat{y}_3= −8.257 + 1.08073x_3$，并在计算 $F_3 = \hat{y}_3 + 0.829e_2$ 时使用 $e_2$ 的值。
- 迭代。

## T.2.5 - 进阶方法

> **注意**，第 T2.5.1–T2.5.4 节的材料比前面各课的技术性明显更强。它是对这一进阶主题的入门介绍；考虑到材料的技术性，在本课程的语境下可以把这部分视为选读内容。

本节介绍时间序列分析中使用的几种更进阶的技术。虽然它们与我们已经讨论过的自回归误差结构关系更外围，但由于这些模型是在回归框架中构建的，它们与本课密切相关。此外，回归课程通常是任何时间序列课程的先修课，因此至少让读者接触一些更常被研究的时间序列技术是有帮助的。

{{< reader-block "Note" "译者注" >}}
原课小节编号与页面出现顺序不一致：按源稿的顺序，T.2.5.4 出现在 T.2.5.2 之前，而 T.2.5.3 最后。本译本保持原课的先后顺序与编号，不重新编号或调序。
{{< /reader-block >}}

---

### T.2.5.1 - ARIMA 模型

由于许多时间序列模型具有回归结构，引入一类一般的时间序列模型是有益的；它们称为**自回归积分移动平均（autoregressive integrated moving averages）** 或 **ARIMA 模型（ARIMA models）** 。它们也被称为 **Box-Jenkins 模型（Box-Jenkins models）** ，因为识别、拟合、检验和利用 ARIMA 模型的系统化方法学是由 George Box 和 Gwilym Jenkins 在 1976 年推广开来的。在写出一般 ARIMA 模型之前，我们需要再引入几个概念。

假设我们有一个时间序列 $Y_{1},Y_{2},\ldots,Y_{t}$。如果每个 *Y* 的值都由某个数学公式**精确**确定，则称该序列是**确定性（deterministic）** 的。如果 *Y* 的未来值只能通过其概率分布来描述，则称该序列是一个**随机过程（stochastic process）** 。[^t251] 随机过程的一个特殊类别是**平稳随机过程（stationary stochastic process）** ：当该过程的概率分布对所有起始 *t* 值都相同时，就出现这种情形。这样的过程完全由其均值、方差和自相关函数确定。当一个时间序列表现出非平稳行为时，我们的部分目标就是把它变换成一个平稳过程。

[^t251]: 应当指出，随机过程本身就是一个被大量研究且非常重要的统计主题。

当平稳性不成问题时，我们可以如下定义**自回归移动平均（autoregressive moving average）** 或 **ARMA** 模型：

$$\begin{equation*} Y_{t}=\sum_{i=1}^{p}\phi_{i}Y_{t-i}+a_{t}-\sum_{j=1}^{q}\theta_{j}a_{t-j}, \end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源公式中第一项求和号写作 `\sum\_{i=1}^{p}`（下划线前多了一个反斜杠），会使该处 TeX 无法正常排版；本译本只删去这个多余的反斜杠，写作 `\sum_{i=1}^{p}`，数学内容未改。
{{< /reader-block >}}

其中 $\phi_{1},\ldots,\phi_{p}$ 是待估计的自回归参数，$\theta_{1},\ldots,\theta_{q}$ 是待估计的移动平均参数，而 $a_{1},\ldots,a_{t}$ 是一系列未知的随机误差（或残差），假定它们服从正态分布。这也称为 ARMA(*p*,*q*) 模型。通过引入 **Box-Jenkins 后移算子（backshift operator）** 可以简化该模型；后移算子由以下关系定义：

$$\begin{equation*} B^{p}X_{t}=X_{t-p}, \end{equation*}$$

其中 $X_{1},\ldots,X_{t}$ 是任意时间序列，且 $p<t$。使用后移记号可得：

$$\begin{equation*} \biggl(1-\sum_{i=1}^{p}\phi_{i}B^{i}\biggr)Y_{t}=\biggl(1-\sum_{j=1}^{q}\theta_{j}B^{j}\biggr)a_{t}, \end{equation*}$$

它常常进一步简化为

$$\begin{equation*} \phi_{p}(B)Y_{t}=\theta_{q}(B)a_{t}, \end{equation*}$$

其中 $\phi_{p}(B)=(1-\sum_{i=1}^{p}\phi_{i}B^{i})$ 且 $\theta_{q}(B)=(1-\sum_{j=1}^{q}\theta_{j}B^{j})$。

当时间序列表现出非平稳行为（这在实践中很常见）时，上面给出的 ARMA 模型可以扩展为用差分来书写；差分定义如下：

$$\begin{align*} W_{t}&=Y_{t}-Y_{t-1}=(1-B)Y_{t}\\ W_{t}-W_{t-1}&=Y_{t}-2Y_{t-1}+Y_{t-2}\\ &=(1-B)^{2}Y_{t}\\ & \ \ \vdots\\ W_{t}-\sum_{k=1}^{d}W_{t-k}&=(1-B)^{d}Y_{t}, \end{align*}$$

{{< reader-block "Note" "译者注" >}}
源式把 $d$ 阶差分的一般式写作 $W_t-\sum_{k=1}^{d}W_{t-k}=(1-B)^{d}Y_t$。这与紧邻上行 $d=2$ 的展开不一致：按所写通式，$d=2$ 会多减一个 $W_{t-2}$，$d=1$ 也不等于一阶差分。正确的递推为 $\Delta^{d}Y_t=\Delta^{d-1}Y_t-\Delta^{d-1}Y_{t-1}$，等价于 $\Delta^{d}Y_t=\sum_{j=0}^{d}(-1)^{j}\binom{d}{j}Y_{t-j}$；ARIMA 定义中的 $(1-B)^{d}Y_t$ 本身正确。原式照录，以下模型定义按标准差分记号理解。
{{< /reader-block >}}

其中 *d* 是**差分（differencing）** 的阶数。把 ARMA 模型中的 $Y_{t}$ 替换为上面定义的差分，得到正式的 ARIMA(*p*,*d*,*q*) 模型：

$$\begin{equation*} \phi_{p}(B)(1-B)^{d}Y_{t}=\theta_{q}(B)a_{t}. \end{equation*}$$

处理非平稳行为的另一种方法是，直接对时间序列拟合一个线性趋势，然后对线性拟合的残差拟合 Box-Jenkins 模型。这会给出不同的拟合和不同的解释，但仍然是对表现出非平稳性的过程进行建模的一种有效方式。

季节性时间序列也可以纳入 Box-Jenkins 框架。通常推荐以下一般模型：

$$\begin{equation*} \phi_{p}(B)\Phi(P)(B^{s})(1-B)^{d}(1-B^{s})^{D}Y_{t}=\theta_{q}(B)\Theta_{Q}(B^{s})a_{t}, \end{equation*}$$

其中 *p*、*d* 和 *q* 如前定义，*s* 是每个时间框架（例如一年）中的（已知）季节数，*D* 是季节差分的阶数，*P* 和 *Q* 分别是在考虑季节偏移时的自回归阶数和移动平均阶数。此外，算子多项式 $\phi_{p}(B)$ 和 $\theta_{q}(B)$ 如前定义，而 $\Phi_{P}(B)=(1-\sum_{i=1}^{P}\Phi_{i}B^{s\times i})$，$\Theta_{Q}(B)=(1-\sum_{j=1}^{Q}\Theta_{j}B^{s\times j})$。幸运的是，*p*、*d*、*q*、*P*、*D* 和 *Q* 的最大值通常为 2，所以得到的表达式相对简单。

{{< reader-block "Note" "译者注" >}}
上面的季节模型中，源公式把自回归季节算子写作 $\Phi(P)(B^{s})$（$\Phi$ 后没有下标 $P$），而紧随的正文把该算子定义为 $\Phi_{P}(B)$。本译本照源保留模型公式，仅在此指出这处记号的写法差异。
{{< /reader-block >}}

有了上面全部的建模讨论，现在我们简要概述如何在实践中实施 Box-Jenkins 方法学——幸运的是，大多数统计软件包都会替你完成这些：

1. **模型识别（Model Identification）** ：利用数据图、自相关、偏自相关和其他信息，选择一类简单的 ARIMA 模型。这相当于先为 *d* 估计（或猜测）一个合适的值，然后再估计 *p* 和 *q*（在季节性时间序列情形下还包括 *P*、*D* 和 *Q*）。
2. **模型估计（Model Estimation）** ：通过极大似然等优化方法求出自回归和移动平均参数。
3. **诊断检验（Diagnostic Checking）** ：通过研究残差序列（即按时间排序的残差）的自相关来检查拟合模型是否有不足之处。

然后迭代上述步骤，直到拟合模型似乎几乎不再有改进（或没有改进）为止。

---

### T.2.5.4 - 广义最小二乘

也可以通过选择合适的权重矩阵，用加权最小二乘来减小自相关。事实上，这里使用的方法比加权最小二乘更一般。加权最小二乘法使用对角矩阵来帮助纠正非常数方差。然而，在误差相关的模型中，误差具有更复杂的方差–协方差结构（例如前面针对 AR(1) 模型给出的 $\Sigma(1)$）。因此，针对更复杂方差–协方差结构的权重矩阵是非对角的，并要使用**广义最小二乘（generalized least squares）** 方法，而加权最小二乘是它的一个特例。具体而言，当 $\mathrm{Var}(\textbf{Y})=\mathrm{Var}(\pmb{\epsilon})=\Omega$ 时，目标是找到一个矩阵 $\Lambda$ 使得：

$$\begin{equation*} \mathrm{Var}(\Lambda\textbf{Y})=\Lambda\Omega\Lambda^{\textrm{T}}=\sigma^{2}\textbf{I}_{n\times n}, \end{equation*}$$

广义最小二乘估计量（有时称为 **Aitken 估计量（Aitken estimator）** ）取 $s \Lambda=\sigma\Omega^{1/2}$，其表达式为

$$\begin{align*} \hat{\beta}_{\textrm{GLS}}&=\arg\min_{\beta}\|\Lambda(\textbf{Y}-\textbf{X}\beta)\|^{2} \\ &=(\textbf{X}^{\textrm{T}}\Omega^{-1}\textbf{X})^{-1}\textbf{X}^{\textrm{T}}\Omega\textbf{Y}. \end{align*}$$

{{< reader-block "Note" "译者注" >}}
此处照源保留原式：$\Lambda$ 前的 `s` 在源文中即存在；并且源式第二行末尾写作 $\textbf{X}^{\textrm{T}}\Omega\textbf{Y}$，而通常的广义最小二乘公式末项为 $\textbf{X}^{\textrm{T}}\Omega^{-1}\textbf{Y}$（相应地，使 $\mathrm{Var}(\Lambda\textbf{Y})=\sigma^{2}\textbf{I}$ 的常用取法是 $\Lambda\propto\Omega^{-1/2}$）。上述两处疑为源文的排印问题；本译本未改动源式，仅提醒读者核对。
{{< /reader-block >}}

选择这样的权重矩阵 $\Omega$ 没有最优的方法。$\Omega$ 含有 $n(n+1)/2$ 个参数，参数太多而无法估计，因此必须施加约束。估计结果将在很大程度上取决于这些假定的约束，所以除非你足够精明（且幸运）地选到了有用的约束，否则广义最小二乘法会很难使用。

---

### T.2.5.2 - 指数平滑

上一节的技术都可以用在**预测（forecasting）** 的语境中；预测是对数据中的模式进行建模、然后外推到未来的艺术，这些模式通常能在时间序列图中看到。在本节中，我们讨论依赖**平滑参数（smoothing parameters）** 的指数平滑方法，这些参数决定了序列的权重衰减得有多快。下面讨论的三种方法，其平滑常数都通过选择使下面三个误差大小准则之一达到最小的值来客观确定：

$$\begin{align*} \textrm{MSE}&=\frac{1}{n}\sum_{t=1}^{n}e_{t}^{2}\\ \textrm{MAE}&=\frac{1}{n}\sum_{t=1}^{n}|e_{t}|\\ \textrm{MAPE}&=\frac{100}{n}\sum_{t=1}^{n}\biggl|\frac{e_{t}}{Y_{t}}\biggr|, \end{align*}$$

其中误差是时刻 *t* 的时间序列实际值与该时刻由所用平滑方法决定的拟合值之差。此外，MSE（一如既往）是均方误差（mean square error），MAE 是平均绝对误差（mean absolute error），MAPE 是平均绝对百分比误差（mean absolute percent error）。

指数平滑方法还需要初始化，因为第 1 期的预测需要第 0 期的预测值，而按定义我们并没有这个值。人们提出了若干种生成起始值的方法。最常用的是**回溯预测法（backcasting method）** ，它把序列倒转，使我们向过去而非向未来预测。这样便产生了所需的起始值。完成这一步后，我们再把序列调回，并照常应用指数平滑算法。

**单指数平滑（Single exponential smoothing）** 在不存在趋势或季节成分时对数据做平滑。该方法的方程为：

$$\begin{equation*}
\hat{Y}_{t}=\alpha(Y_{t}+\sum_{i=1}^{r}(1-\alpha)^{i}Y_{t-i}),
\end{equation*}$$

其中 $\hat{Y}_{t}$ 是序列在时刻 *t* 的预测值，$\alpha$ 是平滑常数。注意 $r<t$，但 *r* 不一定要等于 $t-1$。由上面的方程我们看到，该方法构造的是观测的加权平均。当我们向过去回溯时，每个观测的权重按指数方式递减。因此，由于权重指数式递减，而平均又是一种平滑，这一技术被命名为指数平滑。可以构造一个等价的 ARIMA(0,1,1) 模型来表示单指数平滑器。

**双指数平滑（Double exponential smoothing）** （也称为 **Holt 方法（Holt's method）** ）在存在趋势时对数据做平滑。双指数平滑方程为：

$$\begin{align} L_{t}&=\alpha Y_{t}+(1-\alpha)(L_{t-1}+T_{t-1})\\ T_{t}&=\beta(L_{t}-L_{t-1})+(1-\beta)T_{t-1}\\ \hat{Y}_{t}&=L_{t-1}+T_{t-1}, \end{align}$$

其中 $L_{t}$ 是时刻 *t* 的水平，$\alpha$ 是水平的权重（或平滑常数），$T_{t}$ 是时刻 *t* 的趋势，$\beta$ 是趋势的权重（或平滑常数），其他所有量都如前定义。可以构造一个等价的 ARIMA(0,2,2) 模型来表示双指数平滑器。

最后，**Holt-Winters 指数平滑（Holt-Winters exponential smoothing）** 在趋势和季节性都存在时对数据做平滑；不过这两个成分可以是加法性的，也可以是乘法性的。对于加法模型，方程为：

$$\begin{align*}
L_{t}&=\alpha(Y_{t}-S_{t-p})+(1-\alpha)(L_{t-1}+T_{t-1})\\
T_{t}&=\beta(L_{t}-L_{t-1})+(1-\beta)T_{t-1}\\
S_{t}&=\delta(Y_{t}-L_{t})+(1-\delta)S_{t-p}\\
\hat{Y}_{t}&=L_{t-1}+T_{t-1}+S_{t-p}. \end{align*}$$

对于乘法模型，方程为：

$$\begin{align*}
L_{t}&=\alpha(Y_{t}/S_{t-p})+(1-\alpha)(L_{t-1}+T_{t-1})\\
T_{t}&=\beta(L_{t}-L_{t-1})+(1-\beta)T_{t-1}\\
S_{t}&=\delta(Y_{t}/L_{t})+(1-\delta)S_{t-p}\\
\hat{Y}_{t}&=(L_{t-1}+T_{t-1})S_{t-p}. \end{align*}$$

对这两组方程，所有量都与此前模型中的定义相同，只是现在还多出：$S_{t}$ 是时刻 *t* 的季节成分，$\delta$ 是季节成分的权重（或平滑常数），*p* 是季节周期。

---

### T.2.5.3 - 谱分析

假设我们认为时间序列 $Y_{t}$ 含有一个周期（循环）成分。**谱分析（Spectral analysis）** 采取的方法是把时间序列表示为三角函数的组合。周期成分的一个自然模型为

$$\begin{equation*} Y_{t}=R\cos(ft+d)+e_{t}, \end{equation*}$$

其中 *R* 是变动的**振幅（amplitude）** ，*f* 是周期变动的**频率（frequency）** ，[^t253] *d* 是**相位（phase）** 。利用三角恒等式 $\cos(A+B)=\cos(A)cos(B)-sin(A)sin(B)$，我们可以把上面的模型改写为

$$\begin{equation*} Y_{t}=a\cos(ft)+b\sin(ft)+e_{t}, \end{equation*}$$

其中 $a=R\cos(d)$ 且 $b=-R\sin(d)$。因此，上面的模型是一个含两个预测变量的多元回归模型。

[^t253]: 若取 $2\pi/f$，则称为波长。

时间序列中的变动可以建模为发生在不同频率上的若干不同单个波之和。上面的模型推广为 *k* 个频率之和：

$$\begin{equation*} Y_{t}=\sum_{j=1}^{k}R_{j}\cos(f_{j}t+d_{j})+e_{t}, \end{equation*}$$

它可以改写为

$$\begin{equation*} Y_{t}=\sum_{j=1}^{k}a_{j}\cos(f_{j}t)+\sum_{j=1}^{k}b_{j}\sin(f_{j}t)+e_{t}. \end{equation*}$$

注意，如果 $f_{j}$ 的值是已知常数，并令 $X_{t,r}=\cos(f_{r}t)$、$Z_{t,r}=\sin(f_{r}t)$，那么上面的模型可以改写为多元回归模型

$$\begin{equation*} Y_{t}=\sum_{j=1}^{k}a_{j}X_{t,j}+\sum_{j=1}^{k}b_{j}Z_{t,j}+e_{t}. \end{equation*}$$

上面是**谐波回归（harmonic regression）** 的一个例子。

**傅里叶分析（Fourier analysis）** 是研究用正弦和余弦项之和逼近函数的方法。这样的和称为函数的傅里叶级数表示。谱分析与傅里叶分析相同，只不过它不是逼近一个函数，而是用正弦和余弦项之和来逼近一个包含随机成分的时间序列。此外，谐波回归中的系数（即各 *a* 和各 *b*）可以用多元回归技术来估计。

也可以构造图形来帮助对时间序列做谱分析。虽然这里不展开细节，其基本方法学是把总平方和分割为与各个频率相关的量（就像方差分析那样）。由这些量可以构造频率（或波长）的直方图，称为**周期图（periodograms）** 。还可以构造周期图的一个平滑版本，称为**谱密度（spectral density）** ；它通常比周期图更受青睐。

## 软件帮助：时间序列与自相关

{{< reader-block "Note" "译者注" >}}
源小标题的英文词序作 “Software Help: Time & Series Autocorrelation”（与页首标题 “Time Series & Autocorrelation” 中的 “Time Series” 词序不同）；本译本按原意译为“时间序列与自相关”。
{{< /reader-block >}}

接下来的小节介绍本课各方法的 Minitab 和 R 命令。

### Minitab 帮助：时间序列与自相关

#### Google 股票（自回归模型）

- 选择 Stat > Time Series > Time Series Plot，Series 选择“price”，点击 Time/Scale 按钮，在“Time Scale”下点击“Stamp”，并选择“date”作为 Stamp 列。
- 选择 Stat > Time Series > Partial Autocorrelation，创建 price 的偏自相关图。
- 选择 Calc > Calculator 计算滞后 1 期的 price 变量。
- [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，绘制 price 对 lag1price 的散点图。
- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 price 与 lag1price 做回归（一阶自回归模型）。

#### 地震（自回归模型）

- 选择 Stat > Time Series > Time Series Plot，Series 选择“Quakes”，点击 Time/Scale 按钮，在“Time Scale”下点击“Stamp”，并选择“Year”作为 Stamp 列。
- 选择 Stat > Time Series > Partial Autocorrelation，创建 Quakes 的偏自相关图。
- 选择 Calc > Calculator 计算滞后 1、滞后 2 和滞后 3 期的 Quakes 变量。
- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 Quakes 与这三个滞后变量做回归（三阶自回归模型）。

#### Blaisdell 公司（带自回归误差的回归）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 comsales 与 indsales 做回归（点击“Results”选择 Durbin-Watson 统计量，点击“Storage”保存残差）。
- 选择 Stat > Time Series > Autocorrelation 并选择残差；这会显示自相关函数和 Ljung-Box Q 检验统计量。
- 执行 Cochrane-Orcutt 方法：
  - 选择 Calc > Calculator 计算滞后 1 期的残差变量。
  - [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对残差与滞后 1 期残差做**无截距**回归（选择“Storage”保存估计的系数；估计的斜率 0.631164 就是自相关参数的估计）。
  - 选择 Calc > Calculator 计算变换后的响应变量 `Y_co = comsales-0.631164*LAG(comsales,1)`。
  - 选择 Calc > Calculator 计算变换后的预测变量 `X_co = indsales-0.631164*LAG(indsales,1)`。
  - [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 Y_co 与 X_co 做回归。
  - 把得到的截距参数及其标准误除以 1 – 0.631164 进行变换（斜率参数及其标准误不需要变换）。
- 当 indsales 预计为 175.3 百万美元时，预测第 21 期的 comsales。
- 执行 Hildreth-Lu 方法：
  - 选择 Calc > Calculator 计算变换后的响应变量 `Y_h1.1 = comsales-0.1*LAG(comsales,1)`。
  - 选择 Calc > Calculator 计算变换后的预测变量 `X_h1.1 = indsales-0.1*LAG(indsales,1)`。
  - [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 Y_h1.1 与 X_h1.1 做回归，并记录 SSE。
  - 对一系列自相关参数的估计值重复步骤 1–3，找出 SSE 何时最小（在本例中 0.96 给出最小值）。
  - [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 Y_h1.96 与 X_h1.96 做回归。
  - 把得到的截距参数及其标准误除以 1 – 0.96 进行变换（斜率参数及其标准误不需要变换）。
- 执行一阶差分方法：
  - 选择 Calc > Calculator 计算变换后的响应变量 `Y_fd = comsales-LAG(comsales,1)`。
  - 选择 Calc > Calculator 计算变换后的预测变量 `X_fd = indsales-LAG(indsales,1)`。
  - [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 Y_fd 与 X_fd 做**无截距**回归。
  - 按 mean(comsales) – 斜率估计 × mean(indsales) 计算截距参数。

#### 金属制造商与供应商员工（带自回归误差的回归）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对 metal 与 vendor 做回归（点击“Results”选择 Durbin-Watson 统计量，点击“Storage”保存残差）。
- [创建拟合线图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-fitted-line-plot)。
- [创建残差图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-residual-plots)，并选择“Residuals versus order”。
- 选择 Stat > Time Series > Partial Autocorrelation 并选择残差。
- 按照上面 Blaisdell 公司例子的说明执行 Cochrane-Orcutt 方法。

---

### R 帮助：时间序列与自相关

{{< reader-figure src="stat501-topic2-rlogo.png" alt="R 标志" caption="R 标志" >}}

#### Google 股票（自回归模型）

- 使用 `zoo` 包中的 `read.zoo` 函数，以时间序列格式加载 google_stock 数据。
- 创建该数据的时间序列图。
- 用通常的方式通过 `read-table` 加载 google_stock 数据。
- 使用 `ts` 函数把 price 变量转换为时间序列。
- 创建 price 的偏自相关图。
- 计算滞后 1 期的 price 变量（注意该函数的 lag 参数是 –1，不是 +1）。
- 创建 price 对 lag1price 的散点图。
- 使用 `ts.intersect` 函数创建包含 price 和 lag1price 的数据框。
- 对 price 与 lag1price 做简单线性回归（一阶自回归模型）。

{{< reader-block "Note" "译者注" >}}
原课此处的函数名写作 `read-table`；紧随其后的 R 代码使用的则是 `read.table`。本译本照原文保留 `read-table`，读者以代码中的 `read.table` 为准。
{{< /reader-block >}}

```r
library(zoo)
google.ts <- read.zoo("Data_files/google_stock.txt", format="%m/%d/%Y",
                      header=T)
plot(google.ts)

google <- read.table("Data_files/google_stock.txt", header=T)
attach(google)

price.ts <- ts(price)
pacf(price.ts)

lag1price <- lag(price.ts, -1)
plot(price.ts ~ lag1price, xy.labels=F)

lagdata <- ts.intersect(price.ts, lag1price, dframe=T)
summary(lm(price.ts ~ lag1price, data=lagdata))

detach(google)
```

#### 地震（自回归模型）

- 加载 earthquakes 数据。
- 创建该数据的时间序列图。
- 使用 `ts` 函数把 Quakes 变量转换为时间序列。
- 创建 Quakes 的偏自相关图。
- 计算滞后 1、滞后 2 和滞后 3 期的 Quakes 变量。
- 使用 `ts.intersect` 函数创建包含 Quakes 和三个滞后变量的数据框。
- 对 Quakes 与三个滞后变量做多元线性回归（三阶自回归模型）。

```r
earthquakes <- read.table("Data_files/earthquakes.txt", header=T)
attach(earthquakes)

plot(Year, Quakes, type="b")

Quakes.ts <- ts(Quakes)
pacf(Quakes.ts)

lag1Quakes <- lag(Quakes.ts, -1)
lag2Quakes <- lag(Quakes.ts, -2)
lag3Quakes <- lag(Quakes.ts, -3)

lagdata <- ts.intersect(Quakes.ts, lag1Quakes, lag2Quakes, lag3Quakes, dframe=T)
summary(lm(Quakes.ts ~ lag1Quakes + lag2Quakes + lag3Quakes, data=lagdata))

detach(earthquakes)
```

#### Blaisdell 公司（带自回归误差的回归）

- 加载 blaisdell 数据。
- 对 comsales 与 indsales 拟合简单线性回归模型。
- 使用 `car` 包中的 `dwt` 函数对残差做 Durbin-Watson 检验。
- 对残差做 Ljung-Box 检验。
- 执行 Cochrane-Orcutt 方法来变换变量。
- 当 indsales 预计为 175.3 百万美元时，预测第 21 期的 comsales。
- 执行 Hildreth-Lu 方法来变换变量。
- 执行一阶差分方法来变换变量。

```r
blaisdell <- read.table("Data_files/blaisdell.txt", header=T)
attach(blaisdell)

model.1 <- lm(comsales ~ indsales)
summary(model.1)
# Durbin-Watson Test
library(car)
dwt(model.1)

Box.test(residuals(model.1), lag = 1, type = "Ljung")

# Cochrane-Orcutt Procedure
res.ts <- ts(residuals(model.1))
lag1res <- lag(res.ts, -1)
lagdata1 <- ts.intersect(res.ts, lag1res)
acp <- coef(lm(res.ts ~ lag1res -1, data=lagdata1)) # 0.6311636
y.ts <- ts(comsales)
x.ts <- ts(indsales)
lag1y <- lag(y.ts, -1)
lag1x <- lag(x.ts, -1)
y.co <- y.ts-acp*lag1y
x.co <- x.ts-acp*lag1x
model.2 <- lm(y.co ~ x.co)
summary(model.2)

dwt(model.2)

b0 <- coef(model.2)[1]/(1-acp) 
sqrt(vcov(model.2)[1,1])/(1-acp) 
b1 <- coef(model.2)[2] 

fit.20 <- b0+b1*indsales[20] 
res.20 <- comsales[20]-fit.20 
fit.21 <- b0+b1*175.3 
forecast.21 <- fit.21+acp*res.20 

# Hildreth-Lu Procedure
sse <- vector()
for(i in 1:90){
  y.hl = y.ts-(0.09+0.01*i)*lag1y
  x.hl = x.ts-(0.09+0.01*i)*lag1x
  sse[i] <- sum(residuals(lm(y.hl ~ x.hl))^2)
}
acp <- 0.09+0.01*which.min(sse) 
y.hl = y.ts-acp*lag1y
x.hl = x.ts-acp*lag1x
model.3 <- lm(y.hl ~ x.hl)
summary(model.3)

dwt(model.3)

coef(model.3)[1]/(1-acp) 
sqrt(vcov(model.3)[1,1])/(1-acp)

# First Differences Procedure

y.fd = y.ts-lag1y
x.fd = x.ts-lag1x
dwt(lm(y.fd ~ x.fd))

model.4 <- lm(y.fd ~ x.fd -1)
summary(model.4)

mean(comsales)-coef(model.4)[1]*mean(indsales)

detach(blaisdell)
```

#### 金属制造商与供应商员工（带自回归误差的回归）

- 加载 employee 数据。
- 对 metal 与 vendor 拟合简单线性回归模型。
- 创建带有回归线的数据散点图。
- 创建残差对时间顺序的散点图。
- 创建残差的偏自相关图。
- 使用 `car` 包中的 `dwt` 函数对残差做 Durbin-Watson 检验。
- 执行 Cochrane-Orcutt 方法来变换变量。

```r
employee <- read.table("Data_files/employee.txt", header=T)
attach(employee)

model.1 <- lm(metal ~ vendor)
summary(model.1)

plot(x=vendor, y=metal,
     panel.last = lines(sort(vendor), fitted(model.1)[order(vendor)]))

plot(x=time, y=residuals(model.1), type="b",
     panel.last = abline(h=0, lty=2))

pacf(residuals(model.1))

# Durbin-Watson Test
dwt(model.1)

res.ts <- ts(residuals(model.1))
lag1res <- lag(res.ts, -1)
lagdata1 <- ts.intersect(res.ts, lag1res)
acp <- coef(lm(res.ts ~ lag1res -1, data=lagdata1)) # 0.831385
y.ts <- ts(metal)
x.ts <- ts(vendor)
lag1y <- lag(y.ts, -1)
lag1x <- lag(x.ts, -1)
y.co <- y.ts-acp*lag1y
x.co <- x.ts-acp*lag1x
model.2 <- lm(y.co ~ x.co)
summary(model.2)

coef(model.2)[1]/(1-acp) 
sqrt(vcov(model.2)[1,1])/(1-acp)

detach(employee)
```
