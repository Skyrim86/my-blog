## 概述

在本课中，我们将学习标准线性回归模型的两个重要扩展，而这一模型我们此前已经讨论过。

在本课的第一部分，我们将讨论加权最小二乘（weighted least squares）方法；当存在异方差（heteroscedasticity）时，该方法可用于估计回归参数。

在本课的第二部分，我们将转向一类回归模型，当响应变量为二元变量时，我们可以使用这类模型。

### 学习目标

学完本课，你应该能够：

1. 解释加权最小二乘背后的思想。
2. 将加权最小二乘应用于方差非常数的回归示例。
3. 将 Logistic 回归（logistic regression）技术应用于响应变量为二元变量的数据集。

## 13.1 加权最小二乘

普通最小二乘法（ordinary least squares）假定误差的方差恒定（这称为**同方差性**，homoscedasticity）。当普通最小二乘关于误差方差恒定的假设被违背时（这称为**异方差性**，heteroscedasticity），可以使用**加权最小二乘法**（weighted least squares）。我们所考虑的模型是

$$\begin{equation*} \textbf{Y}=\textbf{X}\beta+\epsilon^{*}, \end{equation*}$$

其中 $\epsilon^{*}$ 假定服从（多元）正态分布，均值向量为 **0**，方差–协方差矩阵非常数：

$$\begin{equation*} \left(\begin{array}{cccc} \sigma^{2}_{1} & 0 & \ldots & 0 \\ 0 & \sigma^{2}_{2} & \ldots & 0 \\ \vdots & \vdots & \ddots & \vdots \\ 0 & 0 & \ldots & \sigma^{2}_{n} \\ \end{array} \right) \end{equation*}$$

如果我们将每个方差的倒数 $\sigma^{2}_{i},$ 定义为权重，$w_i = 1/\sigma^{2}_{i},$ 那么令矩阵 **W** 为包含这些权重的对角矩阵：

$$\begin{equation*}\textbf{W}=\left( \begin{array}{cccc} w_{1} & 0 & \ldots & 0 \\ 0& w_{2} & \ldots & 0 \\ \vdots & \vdots & \ddots & \vdots \\ 0& 0 & \ldots & w_{n} \\ \end{array} \right) \end{equation*}$$

于是加权最小二乘估计为

$$\begin{align*} \hat{\beta}_{WLS}&=\arg\min_{\beta}\sum_{i=1}^{n}\epsilon_{i}^{*2}\\ &=(\textbf{X}^{T}\textbf{W}\textbf{X})^{-1}\textbf{X}^{T}\textbf{W}\textbf{Y} \end{align*}$$

{{< reader-block "Note" "译者注" >}}
源式第一行把加权最小二乘的目标函数写成 $\arg\min_{\beta}\sum_{i=1}^{n}\epsilon_{i}^{*2}$，漏掉了权重。按上文 $\operatorname{Var}(\epsilon_i^{*})=\sigma_i^{2}$ 与 $w_i=1/\sigma_i^{2}$，加权最小二乘的目标应为 $\arg\min_{\beta}\sum_{i=1}^{n}w_i\epsilon_{i}^{*2}$（即 $\sum_i \epsilon_{i}^{*2}/\sigma_i^{2}$）；若最小化未加权平方和，得到的是 OLS。下一行的加权闭式解正确，原式照录。
{{< /reader-block >}}

在这种设定下，我们可以作几点观察：

- 由于每个权重与误差方差成反比，它反映了该观测所包含的信息。因此，误差方差小的观测权重较大，因为它比误差方差大（权重小）的观测包含相对更多的信息。
- 权重要么是已知的（或者更常见的是被估计出来的），并且只需准确到一个比例常数。

为加以说明，考虑著名的 1877 年[高尔顿数据集](https://online.stat.psu.edu/stat501/Data_files/galton.txt)，它由 *X* = Parent（亲本植株的豌豆直径，单位：英寸）与 *Y* = Progeny（由亲本植株的种子培育出的至多 10 株植物所结豌豆的平均直径，单位：英寸）的 7 组测量值组成。数据集中还包含由每个亲本培育出的后代豌豆的标准差 SD。这些标准差反映了响应 *Y* 值中所含的信息（记住这些值是平均值），因此，在估计回归模型时，我们应当对标准差大的观测降权，对标准差小的观测升权。换言之，我们应该使用权重等于 $1/SD^{2}.$ 的加权最小二乘。由 Minitab 得到的该模型的拟合方程为：

$$
\widehat{\text{Progeny}} = 0.12796 + 0.2048 \text{ Parent}
$$

将其与普通最小二乘模型的拟合方程作比较：

$$
\widehat{\text{Progeny}} = 0.12703 + 0.2100 \text{ Parent}
$$

这两个方程差别不大，但通过观察叠加了两条回归线的数据散点图，我们可以对使用加权最小二乘的效果获得一些直观认识：

{{< reader-figure src="stat501-l13-fig-galtonscatterregress-1.png" alt="图 13.1：Progeny 对 Parent 的散点图" caption="图 13.1：Progeny 对 Parent 的散点图" >}}

黑线表示 OLS 拟合，红色虚线表示 WLS 拟合。标准差倾向于随 Parent 值的增大而增大，因此权重倾向于随 Parent 值的增大而减小。于是，在图左侧，观测被升权，红色拟合线被略微拉向数据点；而在图右侧，观测被降权，红色拟合线与数据点的距离则略微更远。

在这个例子中，权重是已知的。在以下其他情形中，权重也是已知的：

- 如果第 *i* 个响应是 $n_i$ 个等方差观测的平均值，那么 $Var\left(y_i \right) =\sigma^2/n_i$ 且 $w_i = n_i.$
- 如果第 *i* 个响应是 $n_i$ 个观测的总和，那么 $Var\left(y_i \right) = n_i\sigma^2$ 且 $w_i$ =1/ $n_i.$
- 如果方差与某个预测变量 $x_i,$ 成正比，那么 $Var\left(y_i \right) = x_i\sigma^2$ 且 $w_i$ =1/ $x_i.$

在实践中，对于其他类型的数据集，**W** 的结构通常是未知的，因此我们必须先进行一次普通最小二乘（OLS）回归。只要回归函数是恰当的，OLS 拟合的第 *i* 个残差平方就是 $\sigma_i^2$ 的一个估计，而第 *i* 个绝对残差就是 $\sigma_i$ 的一个估计（在存在离群值时，后者往往是更有用的估计量）。残差本身的变异性太大，不能直接用来估计权重 $w_i,$ 因此我们改用残差平方来估计方差函数，或用绝对残差来估计标准差函数。然后，我们再用这个方差函数或标准差函数来估计权重。

### 可能的方差函数与标准差函数估计包括：

- 如果残差对某个预测变量的图呈现出喇叭形（megaphone shape），那么就把残差的绝对值对该预测变量作回归。这次回归所得的拟合值就是 $\sigma_{i}.$ 的估计。（并记住 $w_i = 1/\sigma^{2}_{i}$）。
- 如果残差对拟合值的图呈现出喇叭形，那么就把残差的绝对值对拟合值作回归。这次回归所得的拟合值就是 $\sigma_{i}.$ 的估计。
- 如果残差平方对某个预测变量的图呈现出上升趋势，那么就把残差平方对该预测变量作回归。这次回归所得的拟合值就是 $\sigma_{i}^2.$ 的估计。
- 如果残差平方对拟合值的图呈现出上升趋势，那么就把残差平方对拟合值作回归。这次回归所得的拟合值就是 $\sigma_{i}^2.$ 的估计。

使用上述方法之一估计出权重 $w_i,$ 之后，我们就用这些权重来估计加权最小二乘回归模型。下一节我们将考虑这种方法的一些例子。

### 关于加权最小二乘的几个要点：

1. 实践中的困难在于确定误差方差（或标准差）的估计。
2. 系数的加权最小二乘估计通常与“普通”未加权估计几乎相同。如果两者相差较大，可以迭代进行该过程，直到估计系数稳定下来（通常不超过一两次迭代）；这称为**迭代重加权最小二乘**（iteratively reweighted least squares）。
3. 在某些情况下，权重的取值可能基于理论或先前的研究。
4. 在具有大量重复的设计实验中，可以直接根据预测变量每种组合下响应变量的样本方差来估计权重。
5. 权重的使用会（正当地）影响统计区间的宽度。

### 13.1.1 加权最小二乘示例

**例 13.1（计算机辅助学习数据）** [计算机辅助学习数据](https://online.stat.psu.edu/stat501/Data_files/ca_learning_new.txt)收集自一项有 *n* = 12 名学生的计算机辅助学习研究。

| i | Responses | Cost |
| --- | --- | --- |
| 1 | 16 | 77 |
| 2 | 14 | 70 |
| 3 | 22 | 85 |
| 4 | 10 | 50 |
| 5 | 14 | 62 |
| 6 | 17 | 70 |
| 7 | 10 | 55 |
| 8 | 13 | 63 |
| 9 | 19 | 88 |
| 10 | 12 | 57 |
| 11 | 18 | 81 |
| 12 | 11 | 51 |

响应变量是计算机时间的费用（*Y*），预测变量是完成一节课的总作答次数（*X*）。下方给出了数据的散点图。

{{< reader-figure src="stat501-l13-scatterplot_cost_num.png" alt="图 13.2：cost 对 num.responses 的散点图" caption="图 13.2：cost 对 num.responses 的散点图" >}}

从这张散点图来看，用简单线性回归来解释这种关系似乎是恰当的。

首先，对这些数据拟合一条普通最小二乘直线。下面是对这些数据所作简单线性回归拟合的摘要：

**模型摘要**

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 4.59830 | 88.91% | 87.80% | 81.27% |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 19.47 | 5.52 | 3.53 | 0.005 |  |
| num.responses | 3.269 | 0.365 | 8.95 | 0.000 | 1.00 |

**回归方程**

cost = 19.47 + 3.269 num.responses

残差对预测变量值的图显示可能存在方差非常数，因为图中呈现非常轻微的“喇叭”形模式：

{{< reader-figure src="stat501-l13-wls2.png" alt="图 13.3：残差对拟合值图（Versus Fits）" caption="图 13.3：残差对拟合值图（Versus Fits）" >}}

{{< reader-block "Note" "译者注" >}}
源文此处的句子称此图为“残差对预测变量值”的图，但图内标题、图注（Versus Fits）及替代文字（“Versus fits plot where response is cost”）都表明它是残差对拟合值图。源句照译，图与图注保留源内容；阅读时请以图内标注为准。
{{< /reader-block >}}

我们将转而使用加权最小二乘来应对这种可能性。我们将使用的权重以绝对残差对预测变量的回归为基础。在 Minitab 中，我们可以使用回归对话框中的 Storage（存储）按钮来存储残差。然后，我们可以使用 Calc > Calculator（计算 > 计算器）来计算绝对残差。绝对残差对预测变量值的图如下：

{{< reader-figure src="stat501-l13-scatterplot_absres_num.png" alt="图 13.4：absres 对 num.responses 的图" caption="图 13.4：absres 对 num.responses 的图" >}}

我们要使用的权重以绝对残差对预测变量的回归为基础。具体来说，我们将拟合这个模型，使用 Storage 按钮存储拟合值，然后用 Calc > Calculator 把权重定义为 1 除以拟合值的平方。接着，我们按通常方式拟合线性回归模型，但在回归对话框中单击“Options”（选项），并把刚创建的权重选为“Weights”（权重），从而拟合加权最小二乘回归模型。

这次加权最小二乘拟合的摘要如下：

**模型摘要**

| S | R-sq | R-sq(adj) | R-sq(pred) |
| --- | --- | --- | --- |
| 1.15935 | 89.51% | 88.46% | 83.87% |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 17.30 | 4.83 | 3.58 | 0.005 |  |
| num.responses | 3.421 | 0.370 | 9.24 | 0.000 | 1.00 |

请注意，回归估计与普通最小二乘方法相比没有太大变化。下图在同一张散点图上叠加了 OLS 拟合线（黑色）和 WLS 拟合线（红色）。

{{< reader-figure src="stat501-l13-scatterplot-cost-num2-1.png" alt="图 13.5：cost 对 num.responses 的图" caption="图 13.5：cost 对 num.responses 的图" >}}

使用加权最小二乘方法时，学生化残差（记住，Minitab 称它们为“标准化”残差）对预测变量值的图表明，我们已经纠正了喇叭形，因为学生化残差看起来更随机地散布在 0 周围：

{{< reader-figure src="stat501-l13-wls3.png" alt="标准化残差对 num.responses 的图（响应为 cost）" caption="标准化残差对 num.responses 的图（响应为 cost）" >}}

使用加权最小二乘时，用学生化残差来评估模型的适当性至关重要，因为这些残差考虑了用于刻画变化方差的权重。通常的残差不这样做，而且无论分析中使用了什么权重，它们都会保持同样的非恒定方差模式。

**例 13.2（市场份额数据）** 这里有 *n* = 36 个连续月份的市场份额数据（[市场份额数据](https://online.stat.psu.edu/stat501/Data_files/market_share.txt)）。令 *Y* = 产品的市场份额；$X_1$ = 价格；$X_2$ = 若折扣促销生效则为 1，否则为 0；$X_2$ $X_3$ = 若折扣促销和包装促销都生效则为 1，否则为 0。下面的回归结果适用于此情形下有用的模型：

{{< reader-block "Note" "译者注" >}}
源文用并列的 $X_2 X_3$ 表示折扣与包装促销的乘积/联合项：当折扣促销和包装促销都生效时为 1；紧随其后的系数表把它列为 DiscountPromotion。源文没有单独定义 $X_3$；按下文 $X_3=0/1$ 的情形可知，$X_3$ 是包装促销的指示变量。本译本保留原记号。
{{< /reader-block >}}

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 3.196 | 0.356 | 8.97 | 0.000 |  |
| Price | -0.334 | 0.152 | -2.19 | 0.036 | 1.01 |
| Discount | 0.3081 | 0.0641 | 4.80 | 0.000 | 1.68 |
| DiscountPromotion | 0.1762 | 0.0660 | 2.67 | 0.012 | 1.69 |

该模型代表三种不同的情形：

1. 没有折扣的月份（无论是否有包装促销）：X2 = 0（且 X3 = 0 或 1）；
2. 有折扣但没有包装促销的月份：X2 = 1 且 X3 = 0；
3. 既有折扣又有包装促销的月份：X2 = 1 且 X3 = 1。

因此，如果没有折扣且没有包装促销的月份，与没有折扣但有包装促销的月份之间没有显著差异，那么该模型打破层级结构（hierarchy）是可以接受的。

残差图表明方差非常数，且与 $X_2$ 的取值有关：

{{< reader-figure src="stat501-l13-market_plot_01.png" alt="图 13.6：RESI1 对 FITS1 的图" caption="图 13.6：RESI1 对 FITS1 的图" >}}

从这张图可以明显看出，编码为 0 的值的方差小于编码为 1 的值的方差。由折扣定价变量定义的两个独立组的残差方差如下：

| Discount | N | StDev | Variance | 95% CI for StDevs |
| --- | --- | --- | --- | --- |
| 0 | 15 | 0.103 | 0.011 | (0.077, 0.158) |
| 1 | 21 | 0.164 | 0.027 | (0.136, 0.217) |

由于存在这种方差非常数的现象，我们将进行加权最小二乘分析。对于权重，我们使用 $w_i=1 / \hat{\sigma}_i^2$（*i* = 1, 2）。（在 Minitab 中，使用 Calc > Calculator，把“weight”定义为 ‘Discount’/0.027 + (1-‘Discount’)/0.011。）加权最小二乘分析（在回归对话框的 Options 中，把刚定义的“weight”变量设为“weights”）如下：

**方差分析**

| Source | DF | Adj SS | Adj MS | F-Value | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 3 | 96.109 | 32.036 | 30.84 | 0.000 |
| Price | 1 | 4.688 | 4.688 | 4.51 | 0.041 |
| Discount | 1 | 23.039 | 23.039 | 22.18 | 0.000 |
| DiscountPromotion | 1 | 5.634 | 5.634 | 5.42 | 0.026 |
| Error | 32 | 33.246 | 1.039 |  |  |
| Total | 35 | 129.354 |  |  |  |

**系数**

| Term | Coef | SE Coef | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 3.175 | 0.357 | 8.90 | 0.000 |  |
| Price | -0.325 | 0.153 | -2.12 | 0.041 | 1.01 |
| Discount | 0.3083 | 0.0655 | 4.71 | 0.000 | 2.04 |
| DiscountPromotion | 0.1759 | 0.0755 | 2.33 | 0.026 | 2.05 |

一个重要提示：Minitab 的方差分析以加权平方和（weighted SS）来表示。进行加权最小二乘分析时，你应该注意加权情形的 SS 值与未加权情形的 SS 值差别有多大。

还要注意，加权情形的回归系数与未加权情形的系数没有太大差别。因此，使用加权分析可能没有太多明显的益处（尽管区间会更真实地反映数据）。

如果你继续使用加权最小二乘分析，应该再次检查残差图。记住，这时要使用学生化残差！对于这个例子，进行加权最小二乘分析后的学生化残差图如下所示，残差看起来还可以（记住 Minitab 把这些称为标准化残差）。

{{< reader-block "Note" "译者注" >}}
源文此处称“下图给出”加权最小二乘分析后的学生化残差图，但锁定源页在该段之后并没有对应图像（紧接着的下一幅图属于例 13.3，即图 13.7）。此句照源译出；缺失的图无法据源恢复，未自行补图。
{{< /reader-block >}}

**例 13.3（房价数据）** [房价数据集](https://online.stat.psu.edu/stat501/Data_files/home_price.txt)包含以下变量：

$Y$ = 房屋的售价；
$X_1$ = 房屋的平方英尺数；
$X_2$ = 地块的平方英尺数

由于所有变量都高度偏态，我们首先对每个变量作自然对数变换。然后，当我们进行回归分析并观察残差对拟合值的图（见下图）时，会注意到残差呈现出轻微的“喇叭”形或“圆锥”形。

| Term | Coef | SE Coeff | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 1.964 | 0.313 | 6.28 | 0.000 |  |
| logX1 | 1.2198 | 0.0340 | 35.87 | 0.000 | 1.05 |
| logX2 | 0.1103 | 0.0241 | 4.57 | 0.000 | 1.05 |

{{< reader-figure src="stat501-l13-wls4.png" alt="图 13.7：残差对拟合值图（log 模型）" caption="图 13.7：残差对拟合值图（log 模型）" >}}

我们将这张图解读为具有轻微的方差非常数模式，其中变异的程度与均值的大小（均值即拟合值）有关。

因此，我们使用以下步骤来确定合适的权重：

- 存储来自普通最小二乘（OLS）回归的残差和拟合值。
- 计算 OLS 残差的绝对值。
- 把 OLS 残差的绝对值对 OLS 拟合值作回归，并存储这次回归得到的拟合值。这些拟合值是误差标准差的估计。
- 计算权重，令其等于 $1/fits^{2},$ 其中“fits”是上一步回归中的拟合值。

然后，我们重新拟合原来的回归模型，但这次在加权最小二乘（WLS）回归中使用这些权重。

该 WLS 模型的结果与残差图如下：

| Term | Coef | SE Coeff | T-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- |
| Constant | 2.377 | 0.284 | 8.38 | 0.000 |  |
| logX1 | 1.2014 | 0.0336 | 35.72 | 0.000 | 1.08 |
| logX2 | 0.0831 | 0.0217 | 3.83 | 0.000 | 1.08 |

{{< reader-figure src="stat501-l13-residualsvsfits_for_logy2.png" alt="图 13.8：残差对拟合值图（Residuals vs Fits）" caption="图 13.8：残差对拟合值图（Residuals vs Fits）" >}}

## 13.2 Logistic 回归

**Logistic 回归**（logistic regression）对预测变量与分类响应变量之间的关系建模。例如，我们可以用 Logistic 回归对制造样本的各种测量值（如尺寸和化学成分）与“是否会出现大于 10 密耳（mils）的裂缝”这一二元变量（是或否）之间的关系建模。Logistic 回归帮助我们估计在给定一组预测变量的条件下，落入分类响应某个特定水平的概率。根据分类响应变量的性质，我们可以从三种类型的 Logistic 回归中进行选择：

**定义 13.1（二元 Logistic 回归）** 当响应是二元变量（即有两个可能结果）时使用。上面给出的裂缝例子就可以使用二元 Logistic 回归。其他二元响应的例子包括考试通过或未通过、在调查中回答是或否，以及血压高或低。

### 13.2.1 名义 Logistic 回归

当有三个或更多类别、且这些水平没有自然顺序时使用。名义响应的例子可以包括企业中的部门（如市场营销、销售、人力资源）、使用的搜索引擎类型（如 Google、Yahoo!、MSN）以及颜色（黑色、红色、蓝色、橙色）。

### 13.2.2 有序 Logistic 回归

当有三个或更多类别、且这些水平具有自然顺序，但水平的排序并不一定意味着它们之间的间隔相等时使用。有序响应的例子可以包括学生按 1–5 分评价大学课程的有效性、鸡翅的口味等级，以及医疗状况（如良好、稳定、严重、危重）。

对分类响应变量建模时的特殊问题包括：误差项非正态、误差方差非常数，以及对响应函数的约束（即响应被限制在 0 与 1 之间）。这里我们将在二元 Logistic 回归的情形中探讨处理这些问题的方法。第 15.2 节还会讨论名义与有序 Logistic 回归的设定。

多元**二元 Logistic 回归模型**如下：

$$\begin{align}\pi&=\dfrac{\exp(\beta_{0}+\beta_{1}X_{1}+\ldots+\beta_{p-1}X_{p-1})}{1+\exp(\beta_{0}+\beta_{1}X_{1}+\ldots+\beta_{p-1}X_{p-1})} \\&=\dfrac{\exp(\textbf{X}\beta)}{1+\exp(\textbf{X}\beta)}\\&=\dfrac{1}{1+\exp(-\textbf{X}\beta)}\end{align}$$

这里 $\pi$ 表示概率，而不是无理数 3.14…

- $\pi$ 是一个观测落在二元 *Y* 变量的某个指定类别中的概率，通常称为“成功概率”（success probability）。
- 注意，该模型把事件发生的概率描述为 *X* 变量的函数。例如，它可以给出年龄较大者患有心脏病的概率估计。
- 在 Logistic 模型中，由上述这样的方程得到的 $\pi$ 估计总是介于 0 与 1 之间。原因在于：
  - 分子 $\exp(\beta_{0}+\beta_{1}X_{1}+\ldots+\beta_{p-1}X_{p-1})$ 必须为正，因为它是正数（*e*）的幂。
  - 分母是（1 + 分子），所以结果总是小于 1。
- 当只有一个 *X* 变量时，$\pi$ 的理论模型呈拉长的“S”形（或 S 形，sigmoidal shape），其渐近线为 0 和 1；不过，如果 *X* 变量的取值范围有限，在样本估计中我们可能看不到这种“S”形。

对于容量为 *n* 的样本，二元 Logistic 回归的似然（likelihood）由下式给出：

$$\begin{align*}L(\beta;\textbf{y},\textbf{X})&=\prod_{i=1}^{n}\pi_{i}^{y_{i}}(1-\pi_{i})^{1-y_{i}}\\&=\prod_{i=1}^{n}\biggl(\dfrac{\exp(\textbf{X}_{i}\beta)}{1+\exp(\textbf{X}_{i}\beta)}\biggr)^{y_{i}}\biggl(\dfrac{1}{1+\exp(\textbf{X}_{i}\beta)}\biggr)^{1-y_{i}}.\end{align*}$$

由此得到对数似然（log-likelihood）：

$$\begin{align*}\ell(\beta)&=\sum_{i=1}^{n}(y_{i}\log(\pi_{i})+(1-y_{i})\log(1-\pi_{i}))\\&=\sum_{i=1}^{n}(y_{i}\textbf{X}_{i}\beta-\log(1+\exp(\textbf{X}_{i}\beta))).\end{align*}$$

最大化似然（或对数似然）没有闭式解，因此要使用诸如迭代重加权最小二乘之类的技术来求出回归系数的估计 $\hat{\beta}.$

为加以说明，考虑一篇关于 *n* = 27 名白血病患者的数据。[白血病缓解数据集](https://online.stat.psu.edu/stat501/Data_files/leukemia_remission.txt)的响应变量为是否出现白血病缓解（REMISS），出现缓解时取值为 1。

预测变量为：骨髓凝块切片的细胞含量（CELL）、涂片原始细胞分类百分比（SMEAR）、骨髓白血病细胞绝对浸润百分比（INFIL）、骨髓白血病细胞的百分比标记指数（LI）、外周血中原始细胞的绝对数量（BLAST），以及治疗开始前的最高体温（TEMP）。

下面给出 Minitab 得到的估计 Logistic 回归方程及相关显著性检验：

- 选择 Stat > Regression > Binary Logistic Regression > Fit Binary Logistic Model。
- 为 Response 选择“REMISS”（本数据的缓解响应事件编码为 1）。
- 把所有预测变量选为 Continuous predictors（连续预测变量）。
- 单击 Options，并为诊断图选择 Deviance 或 Pearson 残差。
- 单击 Graphs，选择“Residuals versus order”。
- 单击 Results，把“Display of results”改为“Expanded tables”。
- 单击 Storage，选择“Coefficients”。

这会产生以下输出：

**系数**

| Term | Coef | SE Coef | 95% CI | Z-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- | --- |
| Constant | 64.3 | 75.0 | ( -82.7, 211.2) | 0.86 | 0.391 |  |
| CELL | 30.8 | 52.1 | ( -71.4, 133.0) | 0.59 | 0.554 | 62.46 |
| SMEAR | 24.7 | 61.5 | ( -95.9, 145.3) | 0.40 | 0.688 | 434.42 |
| INFILL | -25.0 | 65.3 | ( - 152.9, 103.0) | -0.38 | 0.702 | 471.10 |
| LI | 4.36 | 2.66 | ( -0.85, 9.57) | 1.64 | 0.101 | 4.43 |
| Blast | -0.01 | 2.27 | ( -4.45, 4.43) | -0.01 | 0.996 | 4.18 |
| TEMP | -100.2 | 77.8 | (-252.6, 52.2) | -1.29 | 0.198 | 3.01 |

### Wald 检验

**Wald 检验**（Wald test）是 Logistic 回归中单个回归系数的显著性检验（回想一下，在线性回归中我们使用 *t* 检验）。对于极大似然估计，比值

$$\begin{equation*}Z=\dfrac{\hat{\beta}_{i}}{\textrm{s.e.}(\hat{\beta}_{i})}\end{equation*}$$

可用于检验 $H_{0} \colon \beta_{i}=0.$ 检验的 *p* 值用标准正态曲线来确定。此外，置信区间可以构造为

$$\begin{equation*}\hat{\beta}_{i}\pm z_{1-\alpha/2}\textrm{s.e.}(\hat{\beta}_{i}).\end{equation*}$$

回归系数的估计 $\hat{\beta},$ 在 Minitab 输出的系数表的“Coef”列中给出。该表还给出基于 Wald 检验的系数 $p$ 值。骨髓白血病细胞的指数（LI）具有最小的 *p* 值，因此看来最接近成为是否发生缓解的显著预测变量。在考察数据的各种子集后，我们发现一个良好的模型是只把标记指数作为预测变量的模型：

**系数**

| Term | Coef | SE Coef | 95% CI | Z-Value | P-Value | VIF |
| --- | --- | --- | --- | --- | --- | --- |
| Constant | -3.78 | 1.38 | ( -6.48, -1.08) | -2.74 | 0.006 |  |
| LI | 2.90 | 1.19 | ( -0.57, 5.22) | 2.44 | 0.015 | 1.00 |

**回归方程**

p(1) = exp(Y’)/(1 + exp(Y’))；
Y’ = -3.78 + 2.90 LI

由于这个模型中只有一个预测变量，我们可以创建二元拟合线图（Binary Fitted Line Plot），以直观展示拟合 Logistic 回归曲线的 S 形：

{{< reader-figure src="stat501-l13-binary_fitted_line_plot.png" alt="图 13.9：二元拟合线图（Binary Fitted Line Plot）" caption="图 13.9：二元拟合线图（Binary Fitted Line Plot）" >}}

### 优势、对数优势与优势比

有几种代数上等价的方式可以书写 Logistic 回归模型：

第一种是

$$
\dfrac{\pi}{1-\pi}=\exp(\beta_{0}+\beta_{1}X_{1}+\ldots+\beta_{p-1}X_{p-1}),
$$

这是一个描述处于当前所关注类别的优势的方程。按定义，一个事件的**优势**（odds）是 $\pi$ / (1 - *π*)，其中 *π* 是该事件的概率。例如，如果你在赛马场，某匹马有 80% 的机会赢得比赛，那么它的优势就是 0.80 / (1 - 0.80) = 4，即 4:1。

第二种是

$$
\log\biggl(\dfrac{\pi}{1-\pi}\biggr) = \beta_{0}+\beta_{1}X_{1}+\ldots+\beta_{p-1}X_{p-1},
$$

它表示优势的（自然）对数是 *X* 变量的线性函数（通常称为**对数优势**，log odds）。这也称为成功概率 $\pi.$ 的 **logit 变换**（logit transformation）。

两组预测变量（记为 $\textbf{X}_{(1)}$ 与 $\textbf{X}_{(2)}$）的优势之间的**优势比**（odds ratio，我们将记作 $\theta$）由下式给出

$$\begin{equation*}\theta=\dfrac{(\pi/(1-\pi))|_{\textbf{X}=\textbf{X}_{(1)}}}{(\pi/(1-\pi))|_{\textbf{X}=\textbf{X}_{(2)}}}.\end{equation*}$$

对于二元 Logistic 回归，成功的优势为：

$$\begin{equation*}\dfrac{\pi}{1-\pi}=\exp(\textbf{X}\beta).\end{equation*}$$

把上式代入上面 $\theta$ 的公式，并令 $\textbf{X}_{(1)}$ 与 $\textbf{X}_{(2)}$ 除一个位置外都相等（即只有一个预测变量相差一个单位），我们就能确定该预测变量与响应之间的关系。优势比可以是任意非负数。优势比为 1 是比较的基线，表示响应与预测变量之间没有关联。如果优势比大于 1，那么对于连续预测变量取更高水平（或因子处于所示水平）时，成功的优势更高。特别地，$\textbf{X}_{j}$ 每增加一个单位，优势就乘以 $\exp(\beta_{j}).$ 如果优势比小于 1，那么连续预测变量取更高水平（或因子处于所示水平）时，成功的优势更低。离 1 越远的值表示关联程度越强。

例如，当只有一个预测变量 $X$ 时，成功的优势为：

$$\begin{equation*}\dfrac{\pi}{1-\pi}=\exp(\beta_0+\beta_1X).\end{equation*}$$

如果我们将 *X* 增加一个单位，优势比为

$$\begin{equation*}\theta=\dfrac{\exp(\beta_0+\beta_1(X+1))}{\exp(\beta_0+\beta_1X)}=\exp(\beta_1).\end{equation*}$$

为了说明，白血病例子的相关 Minitab 输出为：

**连续预测变量的优势比**

| Odds Ratio |  | 95% CI |
| --- | --- | --- |
| LI | 18.1245 | (1.7703, 185.5617) |

LI 的优势比 18.1245 按 $\exp(2.89726)$ 计算（在 Minitab 中，单击回归对话框的“Storage”，再选择“Coefficients”，可以查看系数估计的更多小数位）。95% 置信区间按 $\exp(2.89726\pm z_{0.975}*1.19),$ 计算，其中 $z_{0.975}=1.960$ 是标准正态分布的 $97.5^{\textrm{th}}$ 百分位数。优势比的解释是：LI 每增加 1 个单位，白血病缓解的估计优势就乘以 18.1245。不过，由于 LI 似乎落在 0 到 2 之间，说 L1 每增加 .1 个单位，缓解的估计优势乘以 $\exp(2.89726\times 0.1)=1.336.$ 可能更有意义。于是

- 在 LI=0.9 时，白血病缓解的估计优势为 $\exp\{-3.77714+2.89726*0.9\}=0.310.$
- 在 LI=0.8 时，白血病缓解的估计优势为 $\exp\{-3.77714+2.89726*0.8\}=0.232.$
- 由此得到的优势比为 $\dfrac{0.310}{0.232}=1.336,$ 即在 LI=0.9 时的缓解优势与在 L1=0.8 时的缓解优势之比。

注意 $1.336\times 0.232=0.310,$ 这说明了 $\exp(0.1\hat{\beta_{1}})$ 对优势的乘法效应。

{{< reader-block "Note" "译者注" >}}
源文此处两度把预测变量 LI 写成“L1”（“for every .1 unit increase in L1”与“when L1=0.8”）；同段公式与上下文均使用 LI，LI 的优势比表也写作 LI。正文照源文保留 L1 的写法，特此说明。
{{< /reader-block >}}

#### 似然比（或偏差）检验

**似然比检验**（likelihood ratio test）用于检验“$\beta$ 的某个子集全都等于 0”这一原假设。完整模型中的 $\beta$ 个数为 *p*，而简化模型中的 $\beta$ 个数为 *r*。（记住，简化模型是把原假设中的 $\beta$ 设为 0 后得到的模型。）因此，原假设中被检验的 $\beta$ 个数为 $p-r.$ 于是，似然比检验统计量由下式给出：

$$\begin{equation*}\Lambda^{*}=-2(\ell(\hat{\beta}^{(0)})-\ell(\hat{\beta})),\end{equation*}$$

其中 $\ell(\hat{\beta})$ 是拟合（完整）模型的对数似然，$\ell(\hat{\beta}^{(0)})$ 是由原假设指定的（简化）模型在其极大似然估计处取值的对数似然。该检验统计量服从自由度为 $p-r$ 的 $\chi^{2}$ 分布。Minitab 用“偏差”（deviance）来呈现该检验的结果，偏差定义为 $-2$ 乘以对数似然。该检验统计量的记号通常是 $G^2$ = 偏差（简化）– 偏差（完整）。

该检验过程类似于多元线性回归中的一般线性 F 检验。不过要注意，当检验单个系数时，Wald 检验与似然比检验通常不会给出完全相同的结果。

为了说明，白血病例子的相关软件输出为：

**偏差表**

| Source | DF | Adj Dev | Adj Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 1 | 8.299 | 8.299 | 8.30 | 0.004 |
| LI | 1 | 8.299 | 8.299 | 8.30 | 0.004 |
| Error | 25 | 26.073 | 1.043 |  |  |
| Total | 26 | 34.372 |  |  |  |

由于这个例子只有一个预测变量，该表只提供关于 LI 的似然比检验的信息（*p* 值为 0.004），这与先前的 Wald 检验结果（*p* 值为 0.015）相似但不完全相同。偏差表包含以下内容：

- 在本例中，原（简化）模型没有预测变量，因此拟合概率就是成功样本比例 $9/27=0.333333.$ 原模型的对数似然为 $\ell(\hat{\beta}^{(0)})=-17.1859,$ 因此原模型的偏差为 $-2\times-17.1859=34.372,$ 这显示在偏差表的“Total”行中。
- 拟合（完整）模型的对数似然为 $\ell(\hat{\beta})=-13.0365,$ 因此拟合模型的偏差为 $-2\times-13.0365=26.073,$ 这显示在偏差表的“Error”行中。
- 因此，似然比检验统计量为 $\Lambda^{*}=-2(-17.1859-(-13.0365))=8.299,$ 这与 $G^2=34.372-26.073=8.299.$ 相同。
- 该 *p* 值来自自由度为 $2-1=1$ 的 $\chi^{2}$ 分布。

当对多于一个回归系数使用似然比（或偏差）检验时，我们可以先拟合“完整”模型以得到偏差（完整），它显示在所得完整模型偏差表的“Error”行中。然后拟合“简化”模型（即原假设为真时得到的模型）以得到偏差（简化），它显示在所得简化模型偏差表的“Error”行中。例如，Kutner 等人的 *Applied Linear Regression Models*（第 4 版）第 581–582 页的[疾病暴发](https://online.stat.psu.edu/stat501/Data_files/DiseaseOutbreak.txt)例子，其相关偏差表为：

**完整模型**

| Source | DF | Adj Dev | Adj Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 9 | 28.322 | 3.14686 | 28.32 | 0.001 |
| Error | 88 | 93.996 | 1.06813 |  |  |
| Total | 97 | 122.318 |  |  |  |

**简化模型**

| Source | DF | Adj Dev | Adj Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 4 | 21.263 | 5.3159 | 21.26 | 0.000 |
| Error | 93 | 101.054 | 1.06813 |  |  |
| Total | 97 | 122.318 |  |  |  |

{{< reader-block "Note" "译者注" >}}
源表简化模型 Error 行的 Adj Mean 印作 1.06813；该值实际是完整模型 Error 行的 $93.996/88\approx1.0681$。按本行 Adj Dev=101.054、DF=93，Adj Mean 应为 $101.054/93\approx1.0866$。原表数值照录，仅在此说明。
{{< /reader-block >}}

这里完整模型包含四个单因子预测变量项和五个双因子交互项，而简化模型去掉了这些交互项。检验交互项的检验统计量为 $G^2 = 101.054-93.996 = 7.058,$ 将其与自由度为 $10-5=5$ 的卡方分布比较，得到 *p* 值 > 0.05（说明交互项不显著）。

或者，在完整模型中把相应的预测变量项选在最后，并要求 Minitab 输出顺序（I 型）偏差（Sequential (Type I) Deviances）。然后，把所得偏差表中对应的顺序偏差相加，以计算 $G^2.$ 例如，疾病暴发例子的相关偏差表为：

| Source | DF | Seq Dev | Seq Mean | Chi-Square | P-Value |
| --- | --- | --- | --- | --- | --- |
| Regression | 9 | 28.322 | 3.1469 | 28.32 | 0.001 |
| –Age | 1 | 7.405 | 7.4050 | 7.40 | 0.007 |
| –Middle | 1 | 1.804 | 1.8040 | 1.80 | 0.179 |
| –Lower | 1 | 1.606 | 1.6064 | 1.61 | 0.205 |
| Sector | 1 | 10.448 | 10.4481 | 10.45 | 0.001 |
| Age*Middle | 1 | 4.570 | 4.5397 | 4.57 | 0.033 |
| Age*Lower | 1 | 1.015 | 1.0152 | 1.02 | 0.314 |
| Age*Sector | 1 | 1.120 | 1.1202 | 1.12 | 0.290 |
| Middle*Sector | 1 | 0.000 | 0.0001 | 0.00 | 0.993 |
| Lower*Sector | 1 | 0.353 | 0.3531 | 0.35 | 0.3552 |
| Error | 88 | 93.996 | 1.0681 |  |  |
| Total | 97 | 122.318 |  |  |  |

{{< reader-block "Note" "译者注" >}}
源表有两处算术不一致：Age*Middle 行的 Seq Dev=4.570、DF=1，但 Seq Mean 印作 4.5397，应为 4.570；Lower*Sector 行给出 Chi-Square=0.35、DF=1，但 P-Value 印作 0.3552，而 $\chi^{2}_{1}$ 尾概率约为 0.554（按更精确的统计量 0.353 计约为 0.552），两者不符。表内原值照录，仅在此说明。
{{< /reader-block >}}

检验交互项的检验统计量为 $G^2 = 4.570+1.015+1.120+0.000+0.353 = 7.058,$ 与第一种计算相同。

### 拟合优度检验

拟合模型的总体表现可以用几种不同的拟合优度检验（goodness-of-fit tests）来衡量。需要重复数据（即对全部预测变量有相同取值的多个观测）的两种检验是 **Pearson 卡方拟合优度检验**（Pearson chi-square goodness-of-fit test）和**偏差拟合优度检验**（deviance goodness-of-fit test）（类似于多元线性回归的失拟 F 检验）。这两种检验的统计量都近似服从自由度为 *c* - *p* 的卡方分布，其中 *c* 是预测变量不同组合的个数。当检验被拒绝时，存在统计显著的失拟。否则，没有失拟的证据。

相比之下，**Hosmer-Lemeshow 拟合优度检验**（Hosmer-Lemeshow goodness-of-fit test）适用于无重复的数据集或仅含少量重复观测的数据集。该检验根据观测的估计概率对其分组。所得的检验统计量近似服从自由度为 *c - 2* 的卡方分布，其中 *c* 是分组数（通常根据样本量选择在 5 到 10 之间）。

为了说明，白血病例子的相关 Minitab 输出为：

**拟合优度检验**

| Test | DF | Chi-square | P-Value |
| --- | --- | --- | --- |
| Deviance | 25 | 26.07 | 0.404 |
| Pearson | 25 | 23.93 | 0.523 |
| Hosmer-Lemeshow | 7 | 6.87 | 0.442 |

由于这个例子没有重复数据，偏差和 Pearson 拟合优度检验都是无效的，因此应忽略该表的前两行。然而，Hosmer-Lemeshow 检验不需要重复数据，所以我们可以把其较高的 *p* 值解释为没有失拟的证据。

#### R²

线性回归中使用的 $R^{2}$ 计算不能直接推广到 Logistic 回归。Logistic 回归中使用的一种 $R^{2}$ 版本定义为

$$\begin{equation*}R^{2}=\dfrac{\ell(\hat{\beta_{0}})-\ell(\hat{\beta})}{\ell(\hat{\beta_{0}})-\ell_{S}(\beta)},\end{equation*}$$

其中 $\ell(\hat{\beta_{0}})$ 是仅包含截距的模型的对数似然，$\ell_{S}(\beta)$ 是饱和模型（saturated model，即与数据完全拟合的模型）的对数似然。这个 $R^{2}$ 确实从 0 取到 1，其中 1 表示完全拟合。对于无重复数据，$\ell_{S}(\beta)=0,$ 因此公式简化为：

$$\begin{equation*}R^{2}=\dfrac{\ell(\hat{\beta_{0}})-\ell(\hat{\beta})}{\ell(\hat{\beta_{0}})}=1-\dfrac{\ell(\hat{\beta})}{\ell(\hat{\beta_{0}})}.\end{equation*}$$

为了说明，白血病例子的相关 Minitab 输出为：

**模型摘要**

| Deviance R-Sq | Deviance R-Sq(adj) | AIC |
| --- | --- | --- |
| 24.14% | 21.23% | 30.07 |

回想上文，$\ell(\hat{\beta})=-13.0365$ 与 $\ell(\hat{\beta}^{(0)})=-17.1859,$ 因此：

$$\begin{equation*}R^{2}=1-\dfrac{-13.0365}{-17.1859}=0.2414.\end{equation*}$$

注意，由于 $-2$ 这个因子相互抵消，我们简单地用偏差代替对数似然也能得到相同结果：

$$\begin{equation*}R^{2}=1-\dfrac{26.073}{34.372}=0.2414.\end{equation*}$$

**原始残差（Raw Residual）**

**原始残差**（raw residual）是实际响应与模型估计概率之差。原始残差的公式为

$$\begin{equation*}r_{i}=y_{i}-\hat{\pi}_{i}.\end{equation*}$$

**Pearson 残差（Pearson Residual）**

**Pearson 残差**（Pearson residual）除以标准差，以校正原始残差中不相等的方差。Pearson 残差的公式为

$$\begin{equation*}p_{i}=\dfrac{r_{i}}{\sqrt{\hat{\pi}_{i}(1-\hat{\pi}_{i})}}.\end{equation*}$$

**偏差残差（Deviance Residuals）**

**偏差残差**（deviance residuals）也很常用，因为这些残差的平方和就是偏差统计量。偏差残差的公式为

$$\begin{equation*}d_{i}=\pm\sqrt{2\biggl(y_{i}\log\biggl(\dfrac{y_{i}}{\hat{\pi}_{i}}\biggr)+(1-y_{i})\log\biggl(\dfrac{1-y_{i}}{1-\hat{\pi}_{i}}\biggr)\biggr)}.\end{equation*}$$

下面是白血病例子的 Pearson 残差图和偏差残差图。这两张图中没有令人担忧的模式，说明模型没有重大问题。

{{< reader-figure src="stat501-l13-leukemia_output_03.png" alt="图 13.10：Pearson 残差图" caption="图 13.10：Pearson 残差图" >}}

{{< reader-figure src="stat501-l13-leukemia_output_04.png" alt="图 13.11：Pearson 残差图" caption="图 13.11：Pearson 残差图" >}}

{{< reader-block "Note" "译者注" >}}
源文图 13.11 的图注仍写作“Pearson residual plot”，但其替代文字为“Deviance Residual Plot for binary logistic regression model of REMISS vs LI”，且紧邻正文说明这两幅图分别是 Pearson 残差图和偏差残差图。本译本保留源图注；按上下文，图 13.11 实为偏差残差图。
{{< /reader-block >}}

**帽子值（Hat Values）**

帽子矩阵的作用与线性回归情形中类似——衡量每个观测对模型总体拟合的影响——但由于其形式更复杂，解释并不那么清晰。帽子值（即杠杆值，leverages）由下式给出

$$\begin{equation*}h_{i,i}=\hat{\pi}_{i}(1-\hat{\pi}_{i})\textbf{x}_{i}^{\textrm{T}}(\textbf{X}^{\textrm{T}}\textbf{W}\textbf{X})\textbf{x}_{i},\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源文式中的 $(\textbf{X}^{\textrm{T}}\textbf{W}\textbf{X})$ 没有写逆号。按帽子矩阵 $\textbf{H}=\textbf{W}^{1/2}\textbf{X}(\textbf{X}^{\textrm{T}}\textbf{W}\textbf{X})^{-1}\textbf{X}^{\textrm{T}}\textbf{W}^{1/2}$ 的定义，这里应为 $(\textbf{X}^{\textrm{T}}\textbf{W}\textbf{X})^{-1}$。正文公式照源文保留，特此说明。
{{< /reader-block >}}

其中 **W** 是一个 $n\times n$ 对角矩阵，其对角线上的值为 $\hat{\pi}_{i}(1-\hat{\pi}_{i})$（$i=1 ,\ldots,n$）。和以前一样，我们应当调查任何满足 $h_{i,i}>3p/n$ 的观测；如果不满足这一条件，则应调查任何满足 $h_{i,i}>2p/n$ *且非常孤立*的观测。

**学生化残差（Studentized Residuals）**

我们也可以报告前面某些残差的学生化版本。学生化 Pearson 残差由下式给出

$$\begin{equation*}sp_{i}=\dfrac{p_{i}}{\sqrt{1-h_{i,i}}}\end{equation*}$$

学生化偏差残差由下式给出

$$\begin{equation*}sd_{i}=\dfrac{d_{i}}{\sqrt{1-h_{i, i}}}.\end{equation*}$$

**C 与 $\bar{\textrm{C}}$**

**C** 与 $\bar{\textrm{C}}$ 是 Cook 距离（Cook’s distance）在 Logistic 回归中的推广。**C** 度量的是删除第 $i^{\textrm{th}}$ 个观测后，在包括被删除点在内的所有点上拟合 logit 的总体变化；而 $\bar{\textrm{C}}$ 则排除被删除的点。它们的定义为：

$$\begin{equation*}\textrm{C}_{i}=\dfrac{p_{i}^{2}h _{i,i}}{p(1-h_{i,i})^{2}}\end{equation*}$$

{{< reader-block "Note" "译者注" >}}
源文 $\textrm{C}_{i}$ 的公式在分式之后、`\end{equation*}` 之前多了一个反引号（grave accent，U+0060），属排版笔误，会使公式定界出错。本译本略去该多余字符，公式其余部分未改。
{{< /reader-block >}}

以及

$$\begin{equation*}\bar{\textrm{C}}_{i}=\dfrac{p_{i}^{2}h_{i,i}}{p(1-h_{i,i})}.\end{equation*}$$

为了说明，白血病例子的相关 Minitab 输出为：

**异常观测的拟合值与诊断**

| Obs | Probability | Fit | SE Fit | 95% CI | Resid | Std Resid | Del Resid | HI |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | 0.000 | 0.849 | 0.139 | (0.403, 0.979) | -1.945 | -2.11 | -2.19 | 0.149840 |

**异常观测的拟合值与诊断**

| Obs | Cook’s D | DFITS |  |
| --- | --- | --- | --- |
| 8 | 0.58 | -1.08011 | R |

R Large residual

此输出中的默认残差（在 Minitab 的 Regression Options 下设定）是偏差残差，因此观测 8 的偏差残差为 $-1.945,$ 学生化偏差残差为 $-2.11,$ 杠杆（h）为 $0.149840,$ Cook 距离（**C**）为 0.58。

**DFDEV 与 DFCHI**

**DFDEV** 与 **DFCHI** 是分别衡量从数据集中删除一个观测时偏差和 Pearson 卡方的变化量的统计量。这些统计量的大值表明观测拟合得不好。这些统计量的公式为

$$\begin{equation*}\textrm{DFDEV}_{i}=d_{i}^{2}+\bar{\textrm{C}}_{i}\end{equation*}$$

以及

$$\begin{equation*}\textrm{DFCHI}_{i}=\dfrac{\bar{\textrm{C}}_{i}}{h_{i,i}}\end{equation*}$$

### 13.2.3 更多的 Logistic 回归示例

**例 13.4（STAT 200 数据集）** 宾夕法尼亚州立大学 STAT 200 课程的学生被问及是否曾经在饮酒后开车（遗憾的是，该数据集已不再提供）。他们还被问及：“你每月有多少天会至少喝两杯啤酒？”在下面的讨论中，$\pi$ = 学生回答“是”（曾经在饮酒后开车）的概率。我们使用 X = 每月喝两杯啤酒的天数来对此建模。Minitab 的结果如下。

| Variable | Value | Count |
| --- | --- | --- |
| DrivDrnk | Yes | 122 (Event) |
|  | No | 127 |
|  | Total | 249 |

|  | Coef | SE Coef | Z | P | Odds Ratio | 95% CI |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lower | Upper |  |  |  |  |  |  |  |
| Constant | -1.5514 | 0.2661 | -5.83 | 0.000 |  |  |  |  |
| DaysBeer | 0.19031 | 0.02946 | 6.46 | 0.000 | 1.21 | 1.14 | 1.28 |  |

从这些结果中可以看到以下几点：

- 我们看到，样本中有 122/249 名学生回答曾在饮酒后开车。（天哪！）
- 在 Coef 下给出的参数估计为 $\hat{\beta}_0$ = −1.5514，$\hat{\beta}_1$ = 0.19031。
- 估计 $\pi$（即曾饮酒后开车的概率）的模型为

$$\hat{\pi}=\dfrac{\exp(-1.5514+0.19031X)}{1+\exp(-1.5514+0.19031X)}$$

- 变量 *X* = **DaysBeer** 是统计上显著的预测变量（Z = 6.46，P = 0.000）。

我们还可以得到曾饮酒后驾车（受酒精影响）的估计概率（$\pi$）对每月至少喝两杯啤酒的天数的图。

{{< reader-figure src="stat501-l13-fig-probabilityvsdaysbeer-1.png" alt="图 13.12：概率对 DayssBeer 的图" caption="图 13.12：概率对 DayssBeer 的图" >}}

{{< reader-block "Note" "译者注" >}}
源文图 13.12 的图注把 DaysBeer 拼作“DayssBeer”，而其替代文字与正文中的变量名均为 DaysBeer。图注照源文保留，特此说明。
{{< /reader-block >}}

纵轴表示曾饮酒后开车的概率。例如，如果 *X* = 每月喝啤酒 4 天，那么估计概率计算如下：

$$\hat{\pi}=\dfrac{\exp(-1.5514+0.19031(4))}{1+\exp(-1.5514+0.19031(4))}=\dfrac{\exp(-0.79016)}{1+\exp(-0.79016)}=0.312$$

下表给出了其中几个估计概率：

| DaysBeer | 4 | 12 | 20 | 28 |
| --- | --- | --- | --- | --- |
| $\hat{\pi}$ | 0.312 | 0.675 | 0.905 | 0.97 |

在上面给出的结果中，我们看到 **DaysBeer** 的优势比估计为 1.21。它列在系数、标准误等表格的 **Odds Ratio** 之下。样本优势比按 $e^{0.19031}.$ 计算。优势比的解释是：每月喝啤酒的天数每增加一天，曾饮酒后开车的预测优势就乘以 1.21。

上面我们发现，在 *X* = 4 时，曾饮酒后开车的预测概率为 $\hat{\pi}$ = 0.312。因此在 *X* = 4 时，曾饮酒后开车的预测优势为 0.312/(1 − 0.312) = 0.453。要得到 *X* = 5 时的优势，一种方法是将 *X* = 4 时的优势乘以样本优势比。计算为 1.21 × 0.453 = 0.549。（另一种方法是像对 *X* = 4 那样直接计算。）

还要注意，结果给出了优势比的 95% 置信区间估计（1.14 到 1.28）。

现在我们把 **Gender**（男或女）作为一个 *x* 变量（与 **DaysBeer** 一起）纳入。下面给出部分 Minitab 结果。在 **Gender** 下，**male** 这一行说明：程序创建了一个指示变量，学生为男性时取值为 1，学生为女性时取值为 0。

|  | Coef | SE Coef | Z | P | Odds Ratio | 95% CI |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lower | Upper |  |  |  |  |  |  |  |
| Constant | -1.7736 | 0.2945 | -6.02 | 0.000 |  |  |  |  |
| DaysBeer | 0.18693 | 0.03004 | 6.22 | 0.000 | 1.21 | 1.14 | 1.28 |  |
| Gender male | 0.6172 | 0.2954 | 2.09 | 0.037 | 1.85 | 1.04 | 3.31 |  |

从这些结果中可以看到以下几点：

- DaysBeer 和 Gender 的 *p* 值都小于 0.05。这表明两个 *x* 变量都有助于预测曾饮酒后开车的概率。
- 对于 DaysBeer，保留两位小数时优势比仍估计为 1.21（按 $e^{0.18693}$ 计算）。
- 对于 Gender，优势比为 1.85（按 $e^{0.6172}$ 计算）。在保持 DaysBeer 不变的条件下，男性的曾饮酒后开车优势是女性的 1.85 倍。

最后，对多元 Logistic 回归模型进行检验的结果如下：

Log-Likelihood = -139.981

Test that all slopes are zero: G = 65.125, DF = 2, P-Value = 0.000

注意，由于这个卡方检验的 *p* 值为 0.000，因此我们拒绝“所有斜率都等于 0”的原假设。

**例 13.5（毒性数据集）** 进行了一项实验，检验一种有毒物质对昆虫的影响。数据出自 Kutner、Nachtsheim、Neter 与 Li 的教材 *Applied Linear Statistical Models*。

在 6 个剂量水平中的每一个上，都有 250 只昆虫暴露于该物质，并记录死亡的昆虫数（[毒性数据](https://online.stat.psu.edu/stat501/Data_files/toxicity.txt)）。我们可以用 Minitab 把每个剂量水平的观测概率计算为观测死亡数除以 250。

我们使用二元 Logistic 回归模型来描述观测死亡概率与剂量水平之间的关系。由于数据采用事件/试验（event/trial）格式，Minitab 中的操作过程与之前略有不同：

- 选择 Stat > Regression > Binary Logistic Regression > Fit Binary Logistic Model。
- 选择“Response is in event/trial format”。
- 选择“Deaths”作为 Number of events，选择“SampSize”作为 Number of trials（如果愿意，还可以为 Event name 输入“Death”）。
- 选择 Dose 作为连续预测变量。
- 单击 Results，把“Display of results”改为“Expanded tables”。
- 单击 Storage，选择“Fits (event probabilities)”。

Minitab 输出如下：

**系数**

| Term | Coef | SE Coef | 95% CI | Z | P | VIF |
| --- | --- | --- | --- | --- | --- | --- |
| Constant | -2.644 | 0.156 | (-2.950, -2.338) | -16.94 | 0.000 |  |
| Dose | 0.6740 | 0.0391 | (0.5973, 0.7506) | 17.23 | 0.000 | 1.00 |

**连续预测变量的优势比**

| Term | Odds Ratio | 95% CI |
| --- | --- | --- |
| Dose | 1.9621 | (1.8173, 2.1184) |

因此

$$\hat{\pi}=\dfrac{\exp(-2.644+0.674X)}{1+\exp(-2.644+0.674X)}$$

其中 *X* = **Dose**，$\hat{\pi}$ 是（根据模型得到的）昆虫死亡的估计概率。

下面（FITS）给出了六个剂量水平下（根据 Logistic 模型得到的）死亡预测概率。这些概率与报告的观测值（Observed p）非常接近。

**数据展示**

| Row | Dose | SampSize | Deaths | Observed P | FITS |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 250 | 28 | 0.112 | 0.122423 |
| 2 | 2 | 250 | 53 | 0.212 | 0.214891 |
| 3 | 3 | 250 | 93 | 0.372 | 0.349396 |
| 4 | 4 | 250 | 126 | 0.504 | 0.513071 |
| 5 | 5 | 250 | 172 | 0.688 | 0.673990 |
| 6 | 6 | 250 | 197 | 0.788 | 0.802229 |

作为计算估计概率的一个例子，对于 **Dose 1**，我们有

$$\hat{\pi}=\dfrac{\exp(-2.644+0.674(1))}{1+\exp(-2.644+0.674(1))}=0.1224$$

Dose 的优势比为 1.9621，即输出中 Odds Ratio 下的值。它按 $e^{0.674}.$ 计算。优势比的解释是：剂量水平每增加 1 个单位，昆虫死亡的估计优势就乘以 1.9621。

作为优势与优势比的一个例子：

- 在 Dose = 1 时，估计的死亡优势为 $\hat{\pi}/(1− \hat{\pi})$ = 0.1224/(1−0.1224) = 0.1395。
- 在 Dose = 2 时，估计的死亡优势为 $\hat{\pi}/(1− \hat{\pi})$ = 0.2149/(1−0.2149) = 0.2737。
- 优势比 = $\dfrac{0.2737}{0.1395},$ 即 Dose = 2 时的死亡优势与 Dose = 1 时的死亡优势之比。

二元 Logistic 回归模型的一个性质是：无论 *X* 的具体取值如何，*X* 增加一个单位时的优势比都相同。

## 软件帮助 13

下面介绍本课各步骤的 Minitab 和 R 命令。

### Minitab 帮助 13：加权最小二乘与 Logistic 回归

#### 高尔顿豌豆（方差非常数与加权最小二乘）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 Progeny 对 Parent 的普通最小二乘（OLS）简单线性回归模型（在回归对话框中单击“Storage”以存储拟合值）。
- 选择 Calc > Calculator，计算权重变量 = $1/SD^{2}$，并[执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合加权最小二乘（WLS）模型（在回归对话框中单击“Options”以设置权重变量，并单击“Storage”以存储拟合值）。
- [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，绘制数据，然后单击 Editor > Add > Calculated Line，利用存储的拟合值为每个模型添加回归线。

{{< reader-block "Note" "译者注" >}}
源文此处及下文“计算机辅助学习”一节的“Create a basic scatterplot”之后各多出一个孤立的小于号（`<`）；译文按语义处理，不含该字符，其余照译。
{{< /reader-block >}}

#### 计算机辅助学习（方差非常数与加权最小二乘）

- [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，绘制数据。
- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 OLS 模型（单击“Storage”以存储残差和拟合值）。
- 创建 OLS 残差对 num.responses 的基本散点图。
- 选择 Calc > Calculator，计算绝对残差，并创建绝对 OLS 残差对 num.responses 的基本散点图。
- 对绝对残差与 num.responses 作线性回归分析（单击“Storage”以存储拟合值）。
- 选择 Calc > Calculator，计算权重变量 = $1/(\text{fitted values})^{2},$ 并[执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 WLS 模型（单击“Options”以设置权重变量，并单击“Storage”以存储标准化残差和拟合值）。
- [创建基本散点图](https://online.stat.psu.edu/stat501/Minitab_procedures.html#create-a-basic-scatter-plot)，绘制数据，然后单击 Editor > Add > Calculated Line，利用存储的拟合值为每个模型添加回归线。
- 创建 WLS 标准化残差对 num.responses 的基本散点图。

#### 市场份额（方差非常数与加权最小二乘）

- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 OLS 模型（单击“Storage”以存储残差和拟合值）。
- 创建 OLS 残差对拟合值的基本散点图，但选择“With Groups”，按 Discount 标记点。
- 选择 Stat > Basic Statistics > Display Descriptive Statistics，计算 Discount=0 与 Discount=1 的残差方差。
- 选择 Calc > Calculator，计算权重变量 = 1/variance（Discount=0 和 Discount=1 各自），并[执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 WLS 模型（单击“Options”以设置权重变量，并单击“Storage”以存储标准化残差和拟合值）。
- 创建 WLS 标准化残差对拟合值的基本散点图。

#### 房屋价格（方差非常数与加权最小二乘）

- 选择 Calc > Calculator，计算变量的对数变换。
- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 OLS 模型（单击“Storage”以存储残差和拟合值）。
- 创建 OLS 残差对拟合值的基本散点图。
- [执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，对绝对残差与拟合值作回归分析（单击“Storage”以存储拟合值）。
- 选择 Calc > Calculator，计算权重变量 = $1/(\text{fitted values})^{2},$ 并[执行线性回归分析](https://online.stat.psu.edu/stat501/Minitab_procedures.html#perform-a-linear-regression-analysis)，以拟合 WLS 模型（单击“Options”以设置权重变量，并单击“Storage”以存储标准化残差和拟合值）。
- 创建 WLS 标准化残差对拟合值的基本散点图。

#### 白血病缓解（Logistic 回归）

- 选择 Stat > Regression > Binary Logistic Regression > Fit Binary Logistic Model，确保选中“Response in binary response/frequency format”，把 REMISS 放入“Response”框，把 CELL、SMEAR、INFIL、LI、BLAST 和 TEMP 放入“Continuous predictors”框。在单击“OK”之前，单击“Results”，并为“Display of results”选择“Expanded tables”。
- 重复上述操作，但只把 LI 作为单个预测变量。
- 拟合 REMISS 对 LI 的 Logistic 回归模型。
- 选择 Stat > Regression > Binary Fitted Line Plot，创建 REMISS 对 LI 的散点图，并加上基于 Logistic 回归模型的拟合线。
- 在回归对话框中单击“OK”之前，单击“Options”，并在标为“Number of groups for Hosmer-Lemeshow test”的框中输入“10”。这会在输出中生成一个题为“Goodness-of-Fit Tests”的新表，其中包含 Deviance（对本例无效）、Pearson（对本例也无效）和 Hosmer-Lemeshow 拟合优度检验的结果。
- 在回归对话框中单击“OK”之前，单击“Graphs”，选择“Residuals versus Order”，以用偏差残差创建残差图。若要改用 Pearson 残差，请单击回归对话框中的“Options”，并为“Residuals for diagnostics”选择“Pearson”。

#### 疾病暴发（Logistic 回归）

- 选择 Stat > Regression > Binary Logistic Regression > Fit Binary Logistic Model，确保选中“Response in binary response/frequency format”，把 Disease 放入“Response”框，把 Age、Middle、Lower 和 Sector 放入“Continuous predictors”框。在单击“OK”之前，单击“Model”，在左上角框中按住 Shift 选择这四个预测变量，单击“Interactions through order 2”旁的“Add”，再从“Terms in the model”框中删去“Middle*Lower”交互项，因为它没有意义。
- 重复上述操作，但去掉这五个交互项。
- 重复上述操作，但包含这五个交互项；在单击“OK”之前，单击“Options”，并为“Deviances for tests”选择“Sequential (Type I)”。

#### 毒性与昆虫（使用事件/试验数据格式的 Logistic 回归）

- 选择 Stat > Regression > Binary Logistic Regression > Fit Binary Logistic Model，选择“Response in event/trial format”，把 Deaths 放入“Number of events”框，把 SampSize 放入“Number of trials”框，把“Dose”放入“Continuous predictors”框。如果愿意，可以把“Event name”改为“Death”（可选）。在单击“OK”之前，单击“Results”，并为“Display of results”选择“Expanded tables”。
- 选择 Calc > Calculator，把观测概率计算为 Deaths/SampSize。
- 在回归对话框中单击“OK”之前，单击“Storage”，选择“Fits (event probabilities)”。
- 选择 Stat > Regression > Binary Fitted Line Plot，创建观测概率对 Dose 的散点图，并加上基于 Logistic 回归模型的拟合线。

### R 帮助 13：加权最小二乘与 Logistic 回归

{{< reader-figure src="stat501-l13-rlogo.png" alt="R 标志" caption="R 标志" >}}

#### 高尔顿豌豆（方差非常数与加权最小二乘）

- 载入 galton 数据。
- 拟合 Progeny 对 Parent 的普通最小二乘（OLS）简单线性回归模型。
- 使用权重 = $1/{SD^2}.$ 拟合加权最小二乘（WLS）模型。
- 创建数据的散点图，并为每个模型加上回归线。

显示代码

```r
galton <- read.table("Data_files/galton.txt", header=T)
attach(galton)
model.1 <- lm(Progeny ~ Parent)
summary(model.1)

model.2 <- lm(Progeny ~ Parent, weights=1/SD^2)
summary(model.2)

plot(x=Parent, y=Progeny, ylim=c(0.158,0.174),
panel.last = c(lines(sort(Parent), fitted(model.1)[order(Parent)], col="blue"),
lines(sort(Parent), fitted(model.2)[order(Parent)], col="red")))
legend("topleft", col=c("blue","red"), lty=1,
inset=0.02, legend=c("OLS", "WLS"))
detach(galton)
```

#### 计算机辅助学习（方差非常数与加权最小二乘）

- 载入 ca_learning 数据。
- 创建数据的散点图。
- 拟合 OLS 模型。
- 绘制 OLS 残差对 num.responses 的图。
- 绘制绝对 OLS 残差对 num.responses 的图。
- 根据绝对残差对 num.responses 的回归计算拟合值。
- 使用权重 = $1/{(\text{fitted values})^2}.$ 拟合 WLS 模型。
- 创建数据的散点图，并为每个模型加上回归线。
- 绘制 WLS 标准化残差对 num.responses 的图。

显示代码

```r
ca_learning <- read.table("Data_files/ca_learning_new.txt", header=T)
attach(ca_learning)
plot(x=num.responses, y=cost)
model.1 <- lm(cost ~ num.responses)
summary(model.1)

plot(num.responses, residuals(model.1))
plot(num.responses, abs(residuals(model.1)))
wts <- 1/fitted(lm(abs(residuals(model.1)) ~ num.responses))^2
model.2 <- lm(cost ~ num.responses, weights=wts)
summary(model.2)

plot(x=num.responses, y=cost, ylim=c(50,95),
panel.last = c(lines(sort(num.responses), fitted(model.1)[order(num.responses)], col="blue"),
lines(sort(num.responses), fitted(model.2)[order(num.responses)], col="red")))
legend("topleft", col=c("blue","red"), lty=1,
inset=0.02, legend=c("OLS", "WLS"))
plot(num.responses, rstandard(model.2))
detach(ca_learning)
```

#### 市场份额（方差非常数与加权最小二乘）

- 载入 marketshare 数据。
- 拟合 OLS 模型。
- 绘制 OLS 残差对拟合值的图，并用 Discount 标记点。
- 使用 tapply 函数计算 Discount=0 和 Discount=1 的残差方差。
- 使用权重 = 1/variance（Discount=0 和 Discount=1 各自）拟合 WLS 模型。
- 绘制 WLS 标准化残差对拟合值的图。

显示代码

```r
marketshare <- read.table("Data_files/marketshare.txt", header=T)
attach(marketshare)
model.1 <- lm(MarketShare ~ Price + P1 + P2)
summary(model.1)

plot(fitted(model.1), residuals(model.1), col=Discount+1)
vars <- tapply(residuals(model.1), Discount, var)

wts <- Discount/vars[2] + (1-Discount)/vars[1]
model.2 <- lm(MarketShare ~ Price + P1 + P2, weights=wts)
summary(model.2)

plot(fitted(model.2), rstandard(model.2), col=Discount+1)
detach(marketshare)
```

{{< reader-block "Note" "译者注" >}}
源文 R 代码读入 `Data_files/marketshare.txt`，而本课正文所链接的数据文件为 `market_share.txt`。按 2026-12-24 官网内容核验，`marketshare.txt` 返回的是一般 HTML 页面而非数据文件；现有的 `market_share.txt` 的列名是 `Market share`、`Price`、`Discount`、`Promotion` 等，与代码中的 `MarketShare`、`P1`、`P2` 也不一致。代码与正文链接均照源保留，未作替换。
{{< /reader-block >}}

#### 房屋价格（方差非常数与加权最小二乘）

- 载入 realestate 数据。
- 计算变量的对数变换。
- 拟合 OLS 模型。
- 绘制 OLS 残差对拟合值的图。
- 根据绝对残差对拟合值的回归计算拟合值。
- 使用权重 = $1/{(\text{fitted values})^2}.$ 拟合 WLS 模型。
- 绘制 WLS 标准化残差对拟合值的图。

显示代码

```r
realestate <- read.table("Data_files/realestate.txt", header=T)
attach(realestate)
logY <- log(SalePrice)
logX1 <- log(SqFeet)
logX2 <- log(Lot)
model.1 <- lm(logY ~ logX1 + logX2)
summary(model.1)

plot(fitted(model.1), residuals(model.1))
wts <- 1/fitted(lm(abs(residuals(model.1)) ~ fitted(model.1)))^2
model.2 <- lm(logY ~ logX1 + logX2, weights=wts)
summary(model.2)

plot(fitted(model.2), rstandard(model.2))
detach(realestate)
```

{{< reader-block "Note" "译者注" >}}
源文 R 代码读入 `realestate.txt` 并采用其中的 `SalePrice`、`SqFeet`、`Lot`，而正文例 13.3 所链接并给出结果的数据集是 `home_price.txt`（列为 `Sales Price`、`home ft2`、`lot ft2`）。这两个是内容不同的数据文件，分别重新拟合会得到不同的截距与斜率：用 `home_price.txt` 的对数变换复算，可得例 13.3 两张系数表中的 1.964 与 2.377 等结果。此处代码照源保留，未作替换。
{{< /reader-block >}}

#### 白血病缓解（Logistic 回归）

- 载入白血病数据。
- 拟合 REMISS 对 CELL + SMEAR + INFIL + LI + BLAST + TEMP 的 Logistic 回归模型。
- 基于渐近正态性，以及基于对最小二乘估计曲面作剖面（profiling），计算回归参数的 95% 置信区间。
- 拟合 REMISS 对 LI 的 Logistic 回归模型。
- 创建 REMISS 对 LI 的散点图，并加上基于 Logistic 回归模型的拟合线。
- 计算 LI 的优势比及其 95% 置信区间。
- 对 LI 进行似然比（或偏差）检验。
- 计算偏差残差平方和以及 Pearson 残差平方和。
- 使用 ResourceSelection 包中的 hoslem.test 函数进行 Hosmer-Lemeshow 拟合优度检验。
- 计算 Logistic 回归的一个 $R^2$ 版本。
- 使用 Pearson 残差和偏差残差创建残差图。
- 计算帽子值（杠杆值）、学生化残差和 Cook 距离。

显示代码

```r
leukemia <- read.table("Data_files/leukemia_remission.txt", header=T)
attach(leukemia)
model.1 <- glm(REMISS ~ CELL + SMEAR + INFIL + LI + BLAST + TEMP, family="binomial")
summary(model.1)

confint.default(model.1) # based on asymptotic normality
confint(model.1) # based on profiling the least-squares estimation surface
model.2 <- glm(REMISS ~ LI, family="binomial")
summary(model.2)

plot(x=LI, y=REMISS,
panel.last = lines(sort(LI), fitted(model.2)[order(LI)]))
exp(coef(model.2)[2]) 
exp(confint.default(model.2)[2,])
anova(model.2, test="Chisq")

sum(residuals(model.2, type="deviance")^2) 
model.2$deviance 
sum(residuals(model.2, type="pearson")^2) 
library(ResourceSelection)
hoslem.test(model.2$y, fitted(model.2), g=9)

1-model.2$deviance/model.2$null.deviance 
plot(1:27, residuals(model.2, type="pearson"), type="b")
plot(1:27, residuals(model.2, type="deviance"), type="b")
summary(influence.measures(model.2))

hatvalues(model.2)[8] 
residuals(model.2)[8] 
rstudent(model.2)[8] 
cooks.distance(model.2)[8]
detach(leukemia)
```

#### 疾病暴发（Logistic 回归）

- 载入疾病暴发数据。
- 创建交互变量。
- 拟合 Disease 对四个预测变量和五个交互项的“完整”Logistic 回归模型。
- 拟合 Disease 对四个预测变量的“简化”Logistic 回归模型。
- 对五个交互项进行似然比（或偏差）检验。
- 显示含顺序偏差的分析偏差表。

显示代码

```r
disease <- read.table("Data_files/DiseaseOutbreak.txt", header=T)
attach(disease)
Age.Middle <- Age*Middle
Age.Lower <- Age*Lower
Age.Sector <- Age*Sector
Middle.Sector <- Middle*Sector
Lower.Sector <- Lower*Sector
model.1 <- glm(Disease ~ Age + Middle + Lower + Sector + Age.Middle + Age.Lower +
Age.Sector + Middle.Sector + Lower.Sector, family="binomial")
model.2 <- glm(Disease ~ Age + Middle + Lower + Sector, family="binomial")
anova(model.2, model.1, test="Chisq")

anova(model.1, test="Chisq")

detach(disease)
```

#### 毒性与昆虫（使用事件/试验数据格式的 Logistic 回归）

- 载入毒性数据。
- 创建 Survivals 变量，以及一个一列为 Deaths、另一列为 Survivals 的矩阵。
- 拟合 Deaths 对 Dose 的 Logistic 回归模型。
- 基于渐近正态性，以及基于对最小二乘估计曲面作剖面，计算回归参数的 95% 置信区间。
- 计算 Dose 的优势比及其 95% 置信区间。
- 显示观测概率和拟合概率。
- 创建观测概率对 Dose 的散点图，并加上基于 Logistic 回归模型的拟合线。

显示代码

```r
toxicity <- read.table("Data_files/toxicity.txt", header=T)
attach(toxicity)
Survivals <- SampSize - Deaths
y <- cbind(Deaths, Survivals)
model.1 <- glm(y ~ Dose, family="binomial")
summary(model.1)

confint.default(model.1) # based on asymptotic normality
confint(model.1) # based on profiling the least-squares estimation surface
exp(coef(model.1)[2]) 
exp(confint.default(model.1)[2,]) 
cbind(Dose, SampSize, Deaths, Deaths/SampSize, fitted(model.1))

plot(x=Dose, y=Deaths/SampSize,
panel.last = lines(sort(Dose), fitted(model.1)[order(Dose)]))
detach(toxicity)
```
