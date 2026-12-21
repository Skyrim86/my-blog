## 学习目标 {.unnumbered}

本课讨论两个主题——方差易变时期的模型（ARCH 模型）以及多变量时间序列的 AR 模型。

完成本课学习后，你应当能够：

1. 对时间序列的方差建模
2. 识别并解释 ARCH 模型
3. 利用多个变量各自的过去滞后以及彼此的过去滞后，对它们进行联合建模

## 11.1 ARCH/GARCH 模型 {.unnumbered}

自回归条件异方差（autoregressive conditionally heteroscedastic，ARCH）模型是时间序列方差的一种模型。ARCH 模型用于描述变化的、可能剧烈波动的方差。尽管 ARCH 模型有可能用来描述随时间逐渐增大的方差，但最常见的情形是序列可能存在短暂的变异增大时期。（逐渐增大的方差若与逐渐上升的均值水平相联系，或许通过变换变量来处理更为合适。）

ARCH 模型产生于计量经济学和金融学问题，这些问题涉及投资或股票在每个时间段的增长（或下降）幅度，因此人们倾向于把它们描述为这一类变量的模型。出于这个原因，本课教材的作者建议，这类问题中所关心的变量可以是 $y_t=(x_{t}-x_{t-1})/x_{t-1}$，即自上一时刻以来获益或损失的比例；或 $log (x_t / x_{t-1})=log(x_t)-log(x_{t-1})$，即本期值与上一期值之比的对数。并不一定要求其中之一是主要关注的变量。ARCH 模型可以用于任何具有方差增大或减小时期的序列。例如，这可能是对数据拟合 ARIMA 模型之后残差所具有的性质。

#### ARCH(1) 方差模型 {.unnumbered}

假定我们正在对序列 $y_t$ 的方差建模。$y_t$ 的方差的 ARCH(1) 模型是：在给定 $y_{t-1}$ 的条件下，时刻 $t$ 的方差为

$$
\tag{1} \text{Var}(y_t | y_{t-1}) = \sigma^2_t = \alpha_0 + \alpha_1 y^2_{t-1}
$$

我们施加约束 $\alpha_0 \geq 0$ 和 $\alpha_1 \geq 0$，以避免出现负方差。

> **注意！**
>
> 时刻 t 的方差与序列在时刻 $t-1$ 的取值相联系。$y^2_{t-1}$ 的相对较大值会使时刻 $t$ 的方差相对较大。这意味着，与 $y^2_{t-1}$ 相对较小的情形相比，当 $y^2_{t-1}$ 相对较大时，站在时刻 $t-1$ 来看，$y_t$ 的取值更难以预测。

如果我们假定序列均值为 0（这总可以通过中心化做到），则 ARCH 模型可以写成

$$
\tag{2} y_t = \sigma_t \epsilon_t,
$$

$$
\text{with } \sigma_t = \sqrt{\alpha_0 + \alpha_1y^2_{t-1}},
$$

$$
\text{and } \epsilon_t \overset{iid}{\sim} (\mu=0,\sigma^2=1)
$$

为了进行推断（以及最大似然估计），我们还会假定 $\epsilon_t$ 服从正态分布。

#### 可能有用的结果 {.unnumbered}

上面式（2）所写的 ARCH(1) 模型具有以下两个可能有用的理论性质：

- $y^2_t$ 具有 AR(1) 模型 $y^2_t = \alpha_0 +\alpha_1y^2_{t-1}+\text{error}$。该模型将是因果的，意思是只有当 $\alpha^2_1 < \frac{1}{3}$ 时，它才能转化为一个合法的无穷阶 MA 模型。
- 当 $0 \leq \alpha_1 \leq 1$ 时，$y_t$ 是白噪声。

> **译校注：** 上述两条是原页的表述，但把几个不同条件混在了一起。对 $y^2_t=\alpha_0+\alpha_1y^2_{t-1}+\text{error}$ 这一 AR(1) 表示，其 AR 系数为 $\alpha_1$；它成为因果 AR(1)（从而可写成合法的 MA($\infty$) 表示）的条件是 $|\alpha_1|<1$（在本模型 $\alpha_1\ge 0$ 下即 $\alpha_1<1$）。条件 $3\alpha_1^2<1$（即 $\alpha_1^2<1/3$）是 ARCH(1) 过程有限四阶矩存在的条件，并不是因果性或无穷阶 MA 表示的条件。此外，$y_t$ 为（协方差平稳的）白噪声要求 $\alpha_1<1$；当 $\alpha_1=1$ 时 $y_t$ 的方差不是有限值。阅读时请把因果性（$|\alpha_1|<1$）、有限四阶矩（$3\alpha_1^2<1$）与白噪声条件（$0\le\alpha_1<1$）区分开。

**例 11.1** 下图是 ARCH 模型

$$
\text{Var}(y_t | y_{t-1}) = \sigma^2_t = 5 + 0.5y^2_{t-1}
$$

生成的一个模拟序列（n = 300）的时间序列图。

> **注意！**
>
> 有几个变异增大的时期，最明显的是在 $t = 100$ 附近。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-simulated-arch-series.png" alt="图 11.1：ARCH(1) 模型的模拟序列（n = 300，α0 = 5，α1 = 0.5）" caption="图 11.1：ARCH(1) 模型的模拟序列（n = 300，α0 = 5，α1 = 0.5）" >}}

刚才绘制的该序列的 ACF 如下：

> **注意！**
>
> 没有显著的相关性，因此该序列看起来是白噪声。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-arch-acf-pacf.png" alt="图 11.2：模拟 ARCH 序列的样本 ACF 与 PACF" caption="图 11.2：模拟 ARCH 序列的样本 ACF 与 PACF" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-arch-squared-acf-pacf.png" alt="图 11.3：模拟 ARCH 序列平方值的样本 ACF 与 PACF" caption="图 11.3：模拟 ARCH 序列平方值的样本 ACF 与 PACF" >}}

平方值的 PACF（见上图）在滞后 1 处只有一个尖峰，而 ACF 逐渐衰减，这提示平方序列可用 AR(1) 模型描述。

### 推广 {.unnumbered}

ARCH(m) 过程是指时刻 $t$ 的方差以过去 m 个时刻的观测为条件的过程，其关系为

$$
\text{Var}(y_t | y_{t-1}, \dots, y_{t-m}) = \sigma^2_t = \alpha_0 + \alpha_1y^2_{t-1} + \dots + \alpha_my^2_{t-m}.
$$

对系数施加一定的约束后，$y_t$ 序列的平方在理论上将是 AR(m)。

广义自回归条件异方差（generalized autoregressive conditionally heteroscedastic，GARCH）模型利用过去平方观测值和过去方差来对时刻 $t$ 的方差建模。例如，GARCH(1,1) 为

$$
\sigma^2_t = \alpha_0 + \alpha_1 y^2_{t-1} + \beta_1\sigma^2_{t-1}
$$

在 GARCH 记号中，第一个下标指右侧 $y^2$ 项的阶数，第二个下标指 $\sigma^2$ 项的阶数。

### 在实践中识别 ARCH/GARCH 模型 {.unnumbered}

最好的识别工具可能是序列的时间序列图。通常很容易看出散布在序列中的变异增大时期。同时考察 $y_t$ 和 $y^2_t$ 的 ACF 与 PACF 可能很有收获。例如，若 $y_t$ 看起来是白噪声，而 $y^2_t$ 看起来是 AR(1)，则提示方差适合 ARCH(1) 模型。若 $y^2_t$ 的 PACF 提示为 AR(m)，则 ARCH(m) 可能适用。若 $y^2_t$ 的 ACF 和 PACF 呈现 ARMA 式的形态，则可能提示 GARCH 模型。在实践中，情况并不会总像本课模拟示例那样理想地吻合。在从序列的时间序列图中发现需要之后，你可能必须尝试各种 ARCH 和 GARCH 结构。

在教材中，请阅读例 5.4（AR(1)-ARCH(1)）和例 5.5（GARCH(1,1)）。本周作业中也会给出相应的 R 代码。

**例 11.2** 下图是 GARCH(1,1) 模型

$$
\text{Var}(x_t | x_{t-1}) = \sigma^2_t = 5 + 0.5x^2_{t-1} + 0.5 \sigma^2_{t-1}
$$

生成的一个模拟序列 $x$（n = 300）的时间序列图。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-simulated-garch-series.png" alt="图 11.4：GARCH(1,1) 模型的模拟序列 x（n = 300）" caption="图 11.4：GARCH(1,1) 模型的模拟序列 x（n = 300）" >}}

下面该序列的 ACF 表明，该序列看起来是白噪声。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-garch-acf-pacf.png" alt="图 11.5：模拟 GARCH 序列的样本 ACF 与 PACF" caption="图 11.5：模拟 GARCH 序列的样本 ACF 与 PACF" >}}

平方序列的 ACF 呈现 ARMA 式的形态，因为 ACF 和 PACF 都逐渐衰减。这提示适合 GARCH(1,1) 模型。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-garch-squared-acf-pacf.png" alt="图 11.6：模拟 GARCH 序列平方值的样本 ACF 与 PACF" caption="图 11.6：模拟 GARCH 序列平方值的样本 ACF 与 PACF" >}}

下面使用 `fGarch` 包对 $x$ 拟合 GARCH(1,1) 模型，其中按前面的讨论将序列中心化，以均值为 0 的序列进行分析。

```r
install.packages("fGarch") #If not already installed
library(fGarch)
y = x - mean(x) #center x ; mean(x) = 0.5423
x.g = garchFit(~garch(1,1), y, include.mean=F)
summary(x.g)
```

以下是部分输出：

```text
         Estimate  Std. Error  t value     Pr(>|t|)
omega  10.1994268   3.2571557 3.131391 1.739806e-03
alpha1  0.5093214   0.1114671 4.569253 4.894650e-06
beta1   0.3526625   0.1040486 3.389402 7.004522e-04
```

这提示 $y_t = x_t - 0.5423$ 的模型为

$$
\tag{3} y_t = \sigma_t \epsilon_t, \text{ with } \sigma_t = \sqrt{10.1994 + 0.5093 y^2_{t-1} + 0.3527 \sigma^2_{t-1}}, \text{ and } \epsilon_t \sim iid N(0,1)
$$

`fGarch` 的摘要给出了检验残差是否服从正态分布的 Jarque Bera 检验，以及熟悉的 Ljung-Box 检验。理想情况下，所有 p 值都应高于 0.05。

以下是标准化残差检验：

```text
Standardised Residuals Tests:
                                 Statistic    p-Value
 Jarque-Bera Test   R    Chi^2   3.4856971 0.17502113
 Shapiro-Wilk Test  R    W       0.9908482 0.05851533
 Ljung-Box Test     R    Q(10)   8.1195477 0.61716083
 Ljung-Box Test     R    Q(15)  10.6948546 0.77391046
 Ljung-Box Test     R    Q(20)  11.6488565 0.92763204
 Ljung-Box Test     R^2  Q(10)   7.4634624 0.68108556
 Ljung-Box Test     R^2  Q(15)   8.8929289 0.88304895
 Ljung-Box Test     R^2  Q(20)  14.9066676 0.78172296
 LM Arch Test       R    TR^2    7.1462367 0.84780015

Information Criterion Statistics:
     AIC      BIC      SIC     HQIC 
6.641594 6.678631 6.641396 6.656416 
```

诊断结果看起来都没有问题。

## 11.2 向量自回归模型 VAR(p) {.unnumbered}

向量自回归（vector autoregressive models，VAR）模型用于多变量时间序列。其结构是每个变量都是自身过去滞后值以及其他变量过去滞后值的线性函数。

例如，假定我们测量三个不同的时间序列变量，记为 $x_{t,1}$、$x_{t,2}$ 和 $x_{t,3}$。

一阶向量自回归模型记为 VAR(1)，形式如下：

$$
x_{t,1} = \alpha_{1} + \phi_{11} x_{t-1,1} + \phi_{12}x_{t-1,2} + \phi_{13}x_{t-1,3} + w_{t,1}
$$

$$
x_{t,2} = \alpha_{2} + \phi_{21} x_{t-1,1} + \phi_{22}x_{t-1,2} + \phi_{23}x_{t-1,3} + w_{t,2}
$$

$$
x_{t,3} = \alpha_{3} + \phi_{31} x_{t-1,1} + \phi_{32}x_{t-1,2} + \phi_{33}x_{t-1,3} + w_{t,3}
$$

每个变量都是集合中所有变量的滞后 1 期值的线性函数。

在 VAR(2) 模型中，所有变量的滞后 2 期值被加到各方程右侧。对于三个 x 变量（或时间序列）的情形，每个方程右侧会有六个预测变量：三个滞后 1 期项和三个滞后 2 期项。

一般而言，对于 VAR(p) 模型，系统中每个变量的前 p 期滞后都用作该变量的回归预测变量。

VAR 模型是更一般的 VARMA 模型的特殊情形。多变量时间序列的 VARMA 模型除包含上述 VAR 结构外，还为每个变量包含移动平均项。更一般地说，这些又是 ARMAX 模型的特殊情形；ARMAX 模型允许加入主要关注的多变量集合之外的预测变量。

这里与教材第 5.6 节一样，我们重点讨论 VAR 模型。

在教材第 304 页，作者拟合了如下形式的模型

$$
\mathbf{x}_t = \Gamma \mathbf{u}_t + \phi \mathbf{x}_{t-1} + \mathbf{w}_t
$$

其中 $\mathbf{u}_t = (1, t)'$ 包含用于同时拟合常数和趋势的项。该模型来自宏观经济数据，在这类数据中，数值的大幅变动会永久性地影响序列的水平。

这里与前面几课有一个不容忽视的差别：我们现在拟合的模型所针对的数据不必是平稳的。在本教材的较早版本中，作者使用以时间指标 $t$ 为预测变量的线性回归，分别对每个序列去趋势。三个序列各自的去趋势值就是该线性回归对 $t$ 回归的残差。去趋势在概念上是有用的，因为它去除了时间可能对每个序列施加的共同引导作用，并像我们在前面几课所见的那样创造了平稳性。这种方法得到的系数相近，但略有不同，因为现在我们是在一个多变量 OLS 模型中同时拟合截距和趋势。

Bernhard Pfaff 编写的 R 包 `vars` 能够拟合带趋势的该模型。下面看两个例子：一个趋势平稳模型和一个平稳模型。

### 趋势平稳模型 {.unnumbered}

教材中的例 5.10 是一个趋势平稳模型，即去趋势后的序列是平稳的。我们不必像上面描述的那样对每个序列去趋势，因为可以直接用 `VAR` 命令把趋势纳入 VAR 模型。下面通过拟合上述模型来考察教材中的代码和示例：

```r
install.packages("vars") #If not already installed
install.packages("astsa") #If not already installed
library(vars)
library(astsa)
x = cbind(cmort, tempr, part)
plot.ts(x , main = "", xlab = "")
fitvar1= VAR(x, p=1, type="both")
summary(fitvar1)
```

- 前两条命令从 `vars` 库载入所需的命令，并从本教材的库中载入所需的数据。
- `cbind` 命令创建响应变量向量（这是多变量响应的必要步骤）。
- `VAR` 命令使用普通最小二乘估计 AR 模型，同时拟合趋势、截距和 ARIMA 模型。`p = 1` 参数要求 AR(1) 结构，`"both"` 同时拟合常数和趋势。对于响应向量，这实际上是一个 `VAR(1)`。

以下是 `VAR` 命令对变量 `tempr` 的输出（教材给出的是 `cmort` 的输出）：

```text
             Estimate  Std. Error   t value     Pr(>|t|)
cmort.l1 -0.244046444 0.042104647 -5.796188 1.199814e-08
tempr.l1  0.486595619 0.036899471 13.187062 2.630720e-34
part.l1  -0.127660994 0.021985184 -5.806683 1.131454e-08
const    67.585597743 5.541549825 12.196154 3.795836e-30
trend    -0.006912455 0.002267963 -3.047869 2.426171e-03
```

各变量的系数列在 Estimate 列中。每个变量名后附加的 `.l1` 表示它们是滞后 1 期变量。

记 T = 温度（temperature），t = 时间（time，按周采集），M = 死亡率（mortality rate），P = 污染（pollution），则温度的方程为

$$
\widehat{T}_t = 67.586 - .007 t - 0.244 M_{t-1} + 0.487 T_{t-1} - 0.128 P_{t-1}
$$

死亡率的方程为

$$
\widehat{M}_t = 73.227 - 0.014 t + 0.465 M_{t-1} - 0.361 T_{t-1} + 0.099 P_{t-1}
$$

污染的方程为

$$
\widehat{P}_t = 67.464 - .005 t - 0.125 M_{t-1} - 0.477 T_{t-1} +0.581 P_{t-1}.
$$

三变量 VAR(1) 残差的协方差矩阵打印在估计结果下方。对角线元素是方差，或许可用于将该模型与更高阶 VAR 模型进行比较。该矩阵的行列式用于计算 BIC 统计量，从而比较该模型与其他模型的拟合（见教材公式 5.89 和 5.90）。

关于这一方法的进一步参考文献，见 Pfaff 的 Analysis of integrated and co-integrated time series with R，以及 Campbell 和 Perron [1991]。

在例 5.11 中，作者给出了死亡率数据 VAR(2) 模型的结果。在 R 中，可以用命令 `summary(VAR(x, p=2, type="both"))` 拟合 VAR(2) 模型。

```r
summary(VAR(x, p=2, type="both"))$varresult$tempr
```

`VAR` 命令显示的输出如下：

```text
Call:
lm(formula = y ~ -1 + ., data = datamat)

Residuals:
    Min      1Q  Median      3Q     Max 
-19.108  -4.093  -0.266   3.669  21.667 

Coefficients:
          Estimate Std. Error t value Pr(>|t|)    
cmort.l1 -0.108889   0.050667  -2.149  0.03211 *  
tempr.l1  0.260963   0.051292   5.088 5.14e-07 ***
part.l1  -0.050542   0.027844  -1.815  0.07010 .  
cmort.l2 -0.040870   0.048587  -0.841  0.40065    
tempr.l2  0.355592   0.051762   6.870 1.93e-11 ***
part.l2  -0.095114   0.029295  -3.247  0.00125 ** 
const    49.880485   6.854540   7.277 1.34e-12 ***
trend    -0.004754   0.002308  -2.060  0.03993 *  
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 6.134 on 498 degrees of freedom
Multiple R-squared:  0.5445,    Adjusted R-squared:  0.5381 
F-statistic: 85.04 on 7 and 498 DF,  p-value: < 2.2e-16
```

同样，特定变量的系数列在 Estimate 列中。例如，温度的估计方程为

$$
\tag{3} y_t = \sigma_t \epsilon_t, \text{ with } \sigma_t = \sqrt{10.1994 + 0.5093 y^2_{t-1} + 0.3527 \sigma^2_{t-1}}, \text{ and } \epsilon_t \sim iid N(0,1)
$$

（译校注：原文此处再次排出了上文式（3）的 GARCH 方程；该式与本段温度方程无关，疑为原页重复排版，今照原样保留。）

$$
\widehat{T}_t = 49.88 - .005 t - 0.109 M_{t-1} + 0.261 T_{t-1} - 0.051 P_{t-1} - 0.041 M_{t-2} + 0.356 T_{t-2} - 0.095 P_{t-2}
$$

我们将在作业中讨论用于比较不同阶数 VAR 模型的信息准则统计量。

残差也可用于分析。例如，如果把程序中的 `VAR` 命令赋给名为 `fitvar2` 的对象，

```r
fitvar2 = VAR(x, p=2, type="both")
```

那么我们就可以访问矩阵 `residuals(fitvar2)`。该矩阵将有三列，每个变量对应一列残差。

例如，可以使用

```r
acf(residuals(fitvar2)[,1])
```

来查看拟合 VAR(2) 模型后死亡率残差的 ACF。

下面是由刚才所述命令得到的 ACF。对于残差 ACF 而言它看起来不错。（开头的大尖峰是不重要的滞后 0 相关。）

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-var2-residual-acf-cmort.png" alt="图 11.7：拟合 VAR(2) 模型后死亡率残差的 ACF" caption="图 11.7：拟合 VAR(2) 模型后死亡率残差的 ACF" >}}

下面两条命令将为另外两个变量的残差生成 ACF。

```r
acf(residuals(fitvar2)[,2])
acf(residuals(fitvar2)[,3])
```

它们同样类似白噪声。

我们还可以在 `acf(residuals(fitvar2))` 给出的互相关矩阵中查看这些图：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l11-var2-residual-acf-ccf-matrix.png" alt="图 11.8：VAR(2) 模型残差的互相关矩阵（对角线为各残差序列的 ACF）" caption="图 11.8：VAR(2) 模型残差的互相关矩阵（对角线为各残差序列的 ACF）" >}}

对角线上的图是上面刚讨论过的每个模型残差各自的 ACF。此外，现在还可以看到各组残差的互相关图。理想情况下，这些图在每个滞后（包括滞后 0）上都应类似白噪声；然而我们确实看到了残留的互相关，尤其是温度与污染之间的互相关。正如作者所指出的，该模型未能充分刻画出这些变量在时间上的全部关联。

### 平稳模型 {.unnumbered}

下面探讨一个原始数据为平稳的例子，并考察用 `VAR` 代码同时拟合常数和趋势来拟合上述模型的结果。我们使用 R，按 VAR(2) 模型

$$
y_{t,1} = 10 +.25y_{t-1,1} - .20y_{t-1,2} -.40y_{t-2,1} -.65y_{t-2,2}
$$

$$
y_{t,2} = 20 +.60y_{t-1,1} - .45y_{t-1,2} +.50y_{t-2,1} +.35y_{t-2,2}
$$

模拟了 n = 500 个样本值。

使用上文解释过的 `VAR` 命令：

```r
y1=scan("var2daty1.dat")
y2=scan("var2daty2.dat")
summary(VAR(cbind(y1,y2), p=2, type="both"))
```

得到如下输出：

```text
Call:
lm(formula = y ~ -1 + ., data = datamat)

Residuals:
     Min       1Q   Median       3Q      Max 
-2.88788 -0.72109  0.01674  0.66900  3.01475 

Coefficients:
        Estimate Std. Error t value Pr(>|t|)    
y1.l1  0.2936164  0.0296083   9.917  < 2e-16 ***
y2.l1 -0.1899661  0.0372244  -5.103 4.78e-07 ***
y1.l2 -0.4534486  0.0374431 -12.110  < 2e-16 ***
y2.l2 -0.6357889  0.0243282 -26.134  < 2e-16 ***
const  9.5042389  0.8742212  10.872  < 2e-16 ***
trend  0.0001730  0.0003116   0.555    0.579    
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 0.9969 on 492 degrees of freedom
Multiple R-squared:  0.8582,    Adjusted R-squared:  0.8568 
F-statistic: 595.5 on 5 and 492 DF,  p-value: < 2.2e-16
```

估计值与模拟系数非常接近，而且如预期那样，趋势不显著。对于平稳数据，当不需要去趋势时，也可以使用 `ar.ols` 命令拟合 `VAR` 模型：

```r
fitvar2 = ar.ols(cbind(y1, y2), order=2)
```

```text
Call:
ar.ols(x = cbind(y1, y2), order.max = 2)

$ar
, , 1

       y1      y2
y1 0.2930 -0.1913
y2 0.6506 -0.3998

, , 2

        y1      y2
y1 -0.4523 -0.6365
y2  0.4534  0.3847


$x.intercept
       y1        y2 
-0.043637 -0.003306 

$var.pred
        y1      y2
y1 0.98244 0.03339
y2 0.03339 0.96656
```

在给出的第一个矩阵中，按行读取即可得到某个变量的系数。前面的逗号后跟 1 或 2，分别表示系数对应滞后 1 期还是滞后 2 期的变量。方程中的截距在 `$x.intercept` 下给出——每个变量一个截距。

`$var.pred` 下的矩阵给出两变量 VAR(2) 残差的方差-协方差矩阵。对角线上的元素是方差，如上所述，或许可用于将该模型与更高阶 VAR 模型进行比较。

AR 系数的标准误由 `fitvar2$asy.se.coef` 命令给出。输出为：

```text
$x.mean
        y1         y2 
0.04443272 0.04407215 

$ar
, , y1

          y1         y2
1 0.02941649 0.02917778
2 0.03716747 0.03686586

, , y2

          y1         y2
1 0.03693359 0.03663388
2 0.02415371 0.02395770
```

与系数一样，按行读取。第一行给出预测 y1 的滞后 1 期变量的系数标准误。第二行给出预测 y2 的系数标准误。

> **译校注：** 原页这段文字对数组维度与读法的说明并不准确；`fitvar2$asy.se.coef$ar` 与上面的系数数组 `$ar` 排放方式不同，不能直接套用“按行读取”。这个标准误数组的三个维度依次是（滞后阶、响应方程、预测变量）：行 `1`、`2` 表示滞后阶，每个块的列 `y1`、`y2` 选择响应方程，第三维标签 `, , y1` 与 `, , y2` 选择预测变量。因此要读取 `summary(VAR(...))` 中 y1 方程（响应变量为 y1，即取列 `y1`）的四个系数标准误，应按如下方式取：滞后 1 期的 y1 项在 `, , y1` 块第 1 行第 `y1` 列（0.02941649），滞后 1 期的 y2 项在 `, , y2` 块第 1 行第 `y1` 列（0.03693359），滞后 2 期的 y1 项在 `, , y1` 块第 2 行第 `y1` 列（0.03716747），滞后 2 期的 y2 项在 `, , y2` 块第 2 行第 `y1` 列（0.02415371）。这些数值与 `summary(VAR(...))` 输出中 y1 方程对应项的标准误（0.0296083、0.0372244、0.0374431、0.0243282）接近，原因是两种估计/去均值处理略有差异。原页“第一行预测 y1、第二行预测 y2”的说法与数组实际结构不符，特此说明。

你可能会注意到，除截距外，这些系数与 `VAR` 命令给出的结果很接近。这是因为 `ar.ols` 对去均值后的 `x-mean(x)` 估计模型。要得到与 `summary(VAR(cbind(y1,y2), p=2, type="const"))` 命令所提供的截距相匹配的结果，必须按如下方式计算截距：

$$
\begin{aligned}(y_{t,1} - \widehat{\mu}_1) &= \alpha_1 + \phi_{11} (y_{t-1,1} - \widehat{\mu}_1) + \phi_{12} (y_{t-1,2} - \widehat{\mu}_2) + \phi_{21}(y_{t-2,1} - \widehat{\mu}_1) + \phi_{22}(y_{t-2,2} - \widehat{\mu}_2) + w_{t,1}\\
y_{t,1} &= \alpha_1 + \widehat{\mu}_1 (1- \phi_{11}- \phi_{21}) - \widehat{\mu}_2 (\phi_{12}+\phi_{22}) + \phi_{11}y_{t-1,1} + \phi_{12} y_{t-1,2} + \phi_{21}y_{t-2,1} + \phi_{22}y_{t-2,2} + w_{t,1} \end{aligned}
$$

在例子中，$y_{t,1}$ 的模拟模型的截距等于

$$
-0.043637 -2.733607*(1-0.2930+0.4523) - 15.45479*(-0.1913-0.6365) = 9.580768,
$$

而 $y_{t,1}$ 的估计方程为

$$
y_{t,1}= 9.58 +.29y_{t-1,1} - .19y_{t-1,2} -.45y_{t-2,1} -.64y_{t-2,2}
$$

> **注意！**
>
> 差分平稳（difference stationary）是指需要差分才能获得平稳性的情形。如果将序列表示为 AR 过程，而 AR 多项式含有一个单位根，即自回归多项式的一个根位于单位圆上（例如对于 AR(1)，$\phi_1 = 1$），则需要进行差分。Dickey-Fuller 检验用于检验单位根的存在性，可在 `tseries` 库中通过命令 `adf.test()` 使用。关于单位根检验的更多内容，可阅读教材第 5.2 节。
