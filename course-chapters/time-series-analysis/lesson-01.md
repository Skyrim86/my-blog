## 概述 {.unnumbered}

本课将介绍时间序列数据以及时间序列数据的重要特征，并开始一些基本的建模。内容包括一阶自回归（autoregressive，AR）模型与自相关函数（autocorrelation function，ACF）。

### 学习目标 {.unnumbered}

完成本课后，你应当能够：

1. 在时间序列图上识别重要特征
2. 识别并解释 AR(1) 模型
3. 解释 ACF
4. 识别弱平稳时间序列
5. 识别何时以及如何取一阶差分

## 1.1 时间序列特征概述 {.unnumbered}

本课将介绍描述与建模时间序列时必须考虑的一些重要特征。这里只作入门的概述，并通过示例加以说明，并非对单变量时间序列建模方法的完整考察。本课只考虑单变量时间序列；两个或多个时间序列之间的关系留待后续讨论。

**定义 1.1（单变量时间序列）** 一个**单变量时间序列**是同一变量随时间依次收集的测量值序列。多数情况下，这些测量按相等的时间间隔进行。

与标准线性回归的一个区别在于，数据不一定独立，也不一定同分布。时间序列的一个本质特征在于，它是一列顺序至关重要的观测值。顺序之所以非常重要，是因为数据中存在相依性，改变顺序可能改变数据的含义。

### 分析的基本目标 {.unnumbered}

分析的基本目标通常是确定一个能够描述时间序列模式的模型。这类模型的用途包括：

1. 描述时间序列模式的重要特征。
2. 解释过去如何影响未来，或者两个时间序列之间如何“相互作用”。
3. 预测序列的未来值。
4. 在某些生产场景中，可能用作衡量产品质量的变量的控制标准。

### 模型类型 {.unnumbered}

“时域”模型有两类基本类型。

1. 将序列的当前值与其过去值及过去的预测误差联系起来的模型——这类模型称为 ARIMA 模型（Autoregressive Integrated Moving Average，自回归积分移动平均）。我们将用相当多的时间讨论这类模型。
2. 以时间索引作为 x 变量的普通回归模型。这类模型有助于对数据作初步描述，并构成若干简单预测方法的基础。

### 首先应考虑的重要特征 {.unnumbered}

初次观察一个时间序列时，首先应考虑以下重要问题：

- 是否存在**趋势**，即测量值平均而言随时间有增加（或减少）的倾向？
- 是否存在**季节性**，即存在与日历时间（如季节、季度、月份、星期几等）相关的、规律性重复的峰谷模式？
- 是否存在**离群值**？在回归中，离群值远离拟合直线；在时间序列数据中，离群值远离其余数据。
- 是否存在与季节因素无关的**长期循环**或周期？
- 随时间推移，方差是否**恒定**，还是方差并非恒定？
- 序列的水平或方差是否存在任何**突变**？

**例 1.1** 下图是世界范围内地震震级超过 7.0 级的年发生次数的**时间序列图**，共涉及连续 99 年。所谓时间序列图，简单地说，就是将变量对时间作图。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-1-quakes-timeseries.png" alt="图 1.1：地震次数的时间序列图" caption="图 1.1：地震次数的时间序列图" >}}

该图的一些特征：

- 在整个时间跨度内**没有一致的趋势**（上升或下降）。序列似乎缓慢地上下游走。在 quakes = 20.2 处绘制的水平线表示该序列的均值。注意，序列往往会在均值同一侧（上方或下方）停留一段时间，然后游走到另一侧。
- 几乎从定义上就可说**不存在季节性**，因为数据是年度数据。
- **没有明显的离群值**。
- 由于序列上下曲折波动，很难判断方差是否恒定，不过数据似乎保持在一个围绕整体波动范围的总体带内。有几处的方差尖峰超出了这一总体带。

最简单的 ARIMA 类模型之一，是用线性模型根据前一时刻的值来预测当前时刻的值。这类模型称为 **AR(1) 模型**，即**一阶自回归模型**（autoregressive model of order 1）。模型的阶数表示我们用过去多少个时刻来预测当前时刻。

考察 AR(1) 模型是否可能适用，一个起点是把序列的取值对序列的**滞后 1 期值**作图。令 $x_t$ 表示序列在任一特定时刻 $t$ 的取值，于是 $x_{t-1}$ 表示该序列在时刻 $t$ 之前一个时刻的取值，也就是说，$x_{t-1}$ 是 $x_t$ 的滞后 1 期值。作为一个简短示例，下表给出地震序列的前五个值及其滞后 1 期值：

| *t* | $x_t$ | $x_{t-1}$（滞后 1 期的值） |
|:---|:---|:---|
| 1 | 13 | \* |
| 2 | 14 | 13 |
| 3 | 8 | 14 |
| 4 | 10 | 8 |
| 5 | 16 | 10 |

对于完整的地震数据集，$x_t$ 对 $x_{t-1}$ 的图如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-2-quakes-lag1-scatter.png" alt="图 1.2：地震次数与其滞后 1 期值的散点图" caption="图 1.2：地震次数与其滞后 1 期值的散点图" >}}

尽管这一关系仅属中等强度，但存在正线性关联，因此 AR(1) 模型可能是有用的模型。

### AR(1) 模型 {.unnumbered}

从理论上说，AR(1) 模型可写为

$$x_t = \delta + \phi_1 x_{t-1} + w_t$$

假设条件：

- $w_t \overset{iid}{\sim} N(0, \sigma^2_w)$，即误差独立地服从均值为 0、方差恒定的正态分布。
- 误差 $w_t$ 的性质与 $x$ 相互独立。

这本质上就是普通一元线性回归方程，但有一点不同。在普通最小二乘回归中，我们通常（虽然实际未必如此）假定 x 变量不是随机的，而是我们可以控制的东西。这里的情况并非如此，但在初次接触时间序列时，我们暂且忽略这一点，先使用普通回归方法；课程后期我们将按“正确”的方式来做。

本例中 AR(1) 回归的 R 输出如下：

```text
Call:
lm(formula = y[, 1] ~ y[, 2])

Residuals:
    Min      1Q  Median      3Q     Max 
-17.666  -3.901  -0.351   3.050  17.138 

Coefficients:
            Estimate Std. Error t value Pr(>|t|)    
(Intercept)  9.19070    1.81924   5.052 2.08e-06 ***
y[, 2]       0.54339    0.08528   6.372 6.47e-09 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 6.122 on 96 degrees of freedom
  (2 observations deleted due to missingness)
Multiple R-squared:  0.2972,    Adjusted R-squared:  0.2899 
F-statistic:  40.6 on 1 and 96 DF,  p-value: 6.471e-09
```

可以看到，斜率系数显著不同于 0，因此滞后 1 期变量是有用的预测变量。不过 $R^2$ 值相对较低，仅为 29.7%，所以该模型的预测效果不会很好。

### 残差分析 {.unnumbered}

在传统回归中，残差对拟合值的图是有用的诊断工具。理想的图形是点呈一条水平带。下面是我们所估计模型的残差对预测值的图。它没有显示出任何严重问题。在拟合值约为 28 处可能存在一个离群值。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-3-quakes-residuals-vs-fits.png" alt="图 1.3：残差对拟合值图（响应变量为地震次数）" caption="图 1.3：残差对拟合值图（响应变量为地震次数）" >}}

**例 1.2** 下图给出了澳大利亚 18 年季度啤酒产量的时间序列。

一些重要特征如下：

- 存在上升趋势，且可能是弯曲的趋势。
- 存在季节性——与年份中的季度相关的、规律性重复的峰谷模式。
- 没有明显的离群值。
- 随着时间推移，变异可能有所增大，不过这一点并不确定。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-4-beer-timeseries.png" alt="图 1.4：澳大利亚季度啤酒产量时间序列图" caption="图 1.4：澳大利亚季度啤酒产量时间序列图" >}}

对于同时呈现趋势与季节性的序列，有相应的 ARIMA 方法可以处理；但本例中我们将使用普通回归方法。

### 处理趋势与季节效应的经典回归方法 {.unnumbered}

若使用传统回归方法，我们可以把啤酒产量数据中的模式建模为随时间变化的趋势与季度效应变量的组合。

设观测序列为 $x_t$，$t = 1,2,...,n$。

- 对于线性趋势，在回归中使用时间索引 $t$ 作为预测变量。
- 对于二次趋势，可考虑同时使用 $t$ 与 $t^2$。
- 对于季度数据，若可能存在季节（季度）效应，可以定义指示变量，例如：当观测位于一年中的第 $j$ 季度时 $S_j=1$，否则为 0。这样的指示变量共有 4 个。

令 $\epsilon_t \overset{iid}{\sim} N(0, \sigma^2)$。具有线性趋势与季节（季度）效应可加成分的模型可以写为：

$$x_t = \beta_1t+\alpha_1S_1+\alpha_2S_2 + \alpha_3S_3 +\alpha_4S_4 + \epsilon_t$$

若要加入二次趋势（本例可能就是这种情况），模型为：

$$x_t = \beta_1t + \beta_2t^2 +\alpha_1S_1 + \alpha_2S_2 + \alpha_3S_3 +\alpha_4S_4 + \epsilon_t$$

> **注意！** 我们已从模型中删去“截距”。这并不是必须的；但如果保留截距，就必须从模型中舍弃一个季节效应变量，以避免共线性问题。

**回到本例**：下面是一个包含二次趋势与季节效应的模型的 Minitab 输出。所有因子在统计上都显著。

```text
Call:
lm(formula = y.beer ~ y.time + y.timesq + s1 + s2 + s3 + s4 - 
    1, data = y)

Residuals:
     Min       1Q   Median       3Q      Max 
-23.7277  -4.5979   0.5705   5.7104  27.3070 

Coefficients:
          Estimate Std. Error t value Pr(>|t|)    
y.time   5.881e-01  2.193e-01   2.682  0.00924 ** 
y.timesq 3.121e-02  2.911e-03  10.724 4.24e-16 ***
s1       2.619e+02  3.937e+00  66.525  < 2e-16 ***
s2       2.122e+02  3.968e+00  53.475  < 2e-16 ***
s3       2.284e+02  3.994e+00  57.183  < 2e-16 ***
s4       3.109e+02  4.018e+00  77.370  < 2e-16 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 9.539 on 66 degrees of freedom
Multiple R-squared:  0.9993,    Adjusted R-squared:  0.9992 
F-statistic: 1.504e+04 on 6 and 66 DF,  p-value: < 2.2e-16
```

#### 残差分析 {.unnumbered}

对本例而言，残差对拟合值的图看起来还不算太差，不过最右侧一长串正残差可能令人担忧。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-5-beer-residuals-vs-fits.png" alt="图 1.5：啤酒产量模型的残差对拟合值图" caption="图 1.5：啤酒产量模型的残差对拟合值图" >}}

当数据按时间收集时，我们通常关心当前时刻的值能否由过去时刻的值预测。在例 1 的地震数据中，我们用 AR(1) 结构对数据建模时已经看到了这一点。然而对于残差，理想的结果是相隔任意给定时段的残差之间相关系数为 0。换言之，残差之间应当互不相关。

### 样本自相关函数（ACF） {.unnumbered}

序列的样本自相关函数（sample autocorrelation function，ACF）给出序列 $x_t$ 与其滞后 1、2、3 期等滞后值之间的相关系数。滞后值可写为 $x_{t-1}, x_{t-2}, x_{t-3}$ 等。ACF 给出 $x_t$ 与 $x_{t-1}$、$x_t$ 与 $x_{t-2}$ 等之间的相关系数。

ACF 可用于识别时间序列数据可能的结构。这件事可能颇为棘手，因为对样本自相关函数往往并不存在唯一的明确解释。我们将在第 1.2 节讨论这一点。模型的残差 ACF 也很有用。残差样本 ACF 的理想情形是任何滞后处都没有显著相关。

下面是例 1.1（地震示例）中我们使用 AR(1) 模型所得残差的 ACF。横轴表示“滞后”（观测之间的时间跨度），纵轴表示自相关。红色线表示统计显著性的界限。这是一个良好的残差 ACF。除我们预期为 1 的滞后 0 处 ACF 外，其余均不显著。这是理想的，因为残差最好不呈现任何剩余自相关。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-6-quakes-residual-acf.png" alt="图 1.6：地震数据 AR(1) 模型残差（RESI1）的 ACF" caption="图 1.6：地震数据 AR(1) 模型残差（RESI1）的 ACF" >}}

例 2 中我们使用的二次趋势加季节性模型的残差 ACF 看起来也不错。同样，残差中在滞后 0 之后似乎没有显著自相关。残差的 ACF 如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-7-beer-residual-acf.png" alt="图 1.7：啤酒产量模型残差的 ACF 图" caption="图 1.7：啤酒产量模型残差的 ACF 图" >}}

## 1.2 样本 ACF 与 AR(1) 模型的性质 {.unnumbered}

本节给出样本自相关函数（ACF）的一般定义，并推导 AR(1) 模型的 ACF 模式。回顾第 1.1 节，AR(1) 模型是用紧邻的前一时刻的值预测时间序列当前值的线性模型。

### 平稳序列 {.unnumbered}

作为预备，我们先定义一个重要概念：平稳序列。ACF 要有意义，序列必须是弱平稳序列。这意味着对任意特定滞后，无论处于时间轴上的哪个位置，自相关都相同。

**定义 1.2（（弱）平稳序列）** 若序列 $x_t$ 满足以下性质，则称其为（弱）平稳的：

- 均值 $E(x_t)$ 对所有 $t$ 都相同。
- $x_t$ 的方差对所有 $t$ 都相同。
- 对每个滞后 $h=1,2,3,\ldots$，$x_t$ 与 $x_{t-h}$ 之间的协方差（以及相关系数）对所有 $t$ 都相同。

**定义 1.3（自相关函数，ACF）** 令 $x_t$ 表示时间序列在时刻 $t$ 的取值。该序列的 ACF 给出 $x_t$ 与 $x_{t-h}$ 之间在 $h=1,2,3,\ldots$ 时的相关系数。理论上，$x_t$ 与 $x_{t-h}$ 之间的自相关等于：

$$\dfrac{\text{Covariance}(x_t, x_{t-h})}{\text{Std.Dev.}(x_t)\text{Std.Dev.}(x_{t-h})} =\dfrac{\text{Covariance}(x_t, x_{t-h})}{\text{Variance}(x_t)}$$

第二个公式中的分母之所以如此，是因为平稳序列的标准差在所有时刻都相同。

弱平稳序列的最后一条性质说明，某一特定滞后的自相关理论值在整个序列上是相同的。平稳序列的一个有趣性质是：从理论上说，它向前与向后的结构相同。

许多平稳序列具有可识别的 ACF 模式。然而，我们在实践中遇到的大多数序列并非平稳。例如，持续的上升趋势就违反了均值对所有 $t$ 都相同的要求。明显的季节模式也违反这一要求。处理非平稳序列的策略将在学期前三周陆续展开。

### 一阶自回归模型 {.unnumbered}

现在来看 AR(1) 模型的理论性质。第 1.1 节已经指出，一阶自回归模型记为 AR(1)。在该模型中，$x$ 在时刻 $t$ 的值是 $x$ 在时刻 $t-1$ 的值的线性函数。模型的代数表达式如下：

$$x_t = \delta + \phi_1x_{t-1}+w_t$$

#### 假设 {.unnumbered}

- $w_t \overset{iid}{\sim} N(0, \sigma^2_w)$，即误差独立地服从均值为 0、方差恒定的正态分布。
- 误差 $w_t$ 的性质与 $x_t$ 相互独立。
- 序列 $x_1, x_2, \ldots$ 是（弱）平稳的。平稳 AR(1) 模型的一个要求是 $|\phi_1| < 1$。下文将说明其原因。

#### AR(1) 的性质 {.unnumbered}

对于具有 AR(1) 模型的时间序列过程，其均值、方差与 ACF 的公式如下。

- $x_t$ 的（理论）**均值**为
  $$E(x_t)=\mu = \dfrac{\delta}{1-\phi_1}$$
- $x_t$ 的**方差**为
  $$\text{Var}(x_t) = \dfrac{\sigma^2_w}{1-\phi_1^2}$$
- 相隔 $h$ 个时间单位的观测之间的**相关系数**为
  $$\rho_h = \phi^h_1$$

这定义了具有 AR(1) 模型的时间序列变量的理论 ACF。

> **注意！**
>
> $\phi_1$ 是 AR(1) 模型中的斜率，现在我们看到它同时也是滞后 1 期的自相关。

这些性质推导的细节见本课附录，供有兴趣的同学参考。

#### AR(1) 模型的 ACF 模式 {.unnumbered}

ACF 性质决定了自相关的一种鲜明模式。当 $\phi_1$ 为正值时，ACF 随滞后 $h$ 增大而呈指数衰减至 0。当 $\phi_1$ 为负值时，ACF 同样随滞后增大呈指数衰减至 0，但自相关的代数符号在正、负之间交替。

下面给出 $\phi_1=0.6$ 的 AR(1) 模型前 12 个滞后的 ACF。

> **注意！** 呈递减拖尾模式：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-8-ar1-phi06-acf.png" alt="图 1.8：$\\phi_1=0.6$ 时 AR(1) 模型前 12 个滞后的理论 ACF" caption="图 1.8：$\\phi_1=0.6$ 时 AR(1) 模型前 12 个滞后的理论 ACF" >}}

$\phi_1=-0.7$ 的 AR(1) 模型的 ACF 如下。

> **注意！** 呈正负交替并逐渐衰减的模式。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-9-ar1-phi-neg07-acf.png" alt="图 1.9：$\\phi_1=-0.7$ 时 AR(1) 模型前 12 个滞后的理论 ACF" caption="图 1.9：$\\phi_1=-0.7$ 时 AR(1) 模型前 12 个滞后的理论 ACF" >}}

**例 1.3** 在地震示例中，我们对全球震级大于 7 的年度地震次数使用了 AR(1) 模型。该序列的样本 ACF 如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-10-quakes-sample-acf.png" alt="图 1.10：地震序列（例 1.3）前 12 个滞后的样本 ACF" caption="图 1.10：地震序列（例 1.3）前 12 个滞后的样本 ACF" >}}

| 滞后 | ACF |
|:----:|:---------:|
| 1.  | 0.541733  |
| 2.  | 0.418884  |
| 3.  | 0.397955  |
| 4.  | 0.324047  |
| 5.  | 0.237164  |
| 6.  | 0.171794  |
| 7.  | 0.190228  |
| 8.  | 0.061202  |
| 9.  | -0.048505 |
| 10. | -0.106730 |
| 11. | -0.043271 |
| 12. | -0.072305 |

样本自相关呈递减趋势，但衰减速度不如 AR(1) 模型应有的那么快。例如，理论上 AR(1) 模型的滞后 2 自相关等于滞后 1 自相关的平方。这里观测到的滞后 2 自相关为 0.418884，略大于滞后 1 自相关的平方（$0.5417332^2= 0.293$）。不过，在第 1.1 节中我们用 AR(1) 模型处理这些数据的效果还算可以，例如残差看起来没有问题。由此引出一个重要观点——样本 ACF 很少会完全符合理论模式。很多时候，只能多试几个模型，看看哪个更合适。

接下来的三周，我们将学习其他 ARIMA 模型的 ACF 模式。每种模型都有不同的 ACF 模式，但在实践中，样本 ACF 的解释并不总是如此明确。

**提醒**：理论上通常假定残差的 ACF 在所有滞后处的相关都为 0。

**例 1.4** 下面是洛杉矶县 1970–1979 年每日心血管疾病死亡率的时间序列：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-11-la-mortality-timeseries.png" alt="图 1.11：洛杉矶县每日心血管疾病死亡率（1970–1979 年）" caption="图 1.11：洛杉矶县每日心血管疾病死亡率（1970–1979 年）" >}}

序列存在轻微的下降趋势，因此可能不是平稳的。为了构造一个（可能）平稳的序列，我们考察一阶差分 $y_t=x_t-x_{t-1}$。这是构造去趋势序列、从而可能得到平稳序列的一种常用时间序列方法。想一想一条直线——$x$ 每变化 1 个单位，$y$ 的平均差分恒定。

一阶差分的时间序列图如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-12-la-mortality-first-diff-ts.png" alt="图 1.12：洛杉矶县心血管死亡率一阶差分的时间序列图" caption="图 1.12：洛杉矶县心血管死亡率一阶差分的时间序列图" >}}

下面的图是一阶差分的自相关函数的样本估计：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-13-la-mortality-first-diff-acf.png" alt="图 1.13：洛杉矶县心血管死亡率一阶差分的样本 ACF" caption="图 1.13：洛杉矶县心血管死亡率一阶差分的样本 ACF" >}}

| 滞后 | ACF       |
|:-----|:----------|
| 1.  | -0.506029 |
| 2.  | 0.205100  |
| 3.  | -0.126110 |
| 4.  | 0.062476  |
| 5.  | -0.015190 |

这看起来像是滞后 1 期自相关为负的 AR(1) 模型模式。

> **注意！** 滞后 2 的相关系数大致等于滞后 1 相关系数的平方。滞后 3 的相关系数几乎恰好等于滞后 1 相关系数的三次方，滞后 4 的相关系数则几乎等于滞后 1 相关系数的四次方。因此，AR(1) 模型可能是拟合一阶差分 $y_t=x_t-x_{t-1}$ 的合适模型。

令 $y_t$ 表示一阶差分，于是 $y_t = x_t - x_{t-1}$，$y_{t-1}= x_{t-1}-x_{t-2}$。可将该 AR(1) 模型写为：

$$y_t = \delta + \phi_1y_{t-1}+w_t$$

使用 R，我们得到*一阶差分*的估计模型为

$$\widehat{y}_t = -0.04627-0.50636y_{t-1}$$

本例的一些 R 代码将在第 1.3 节给出。

### 附录：AR(1) 性质的推导 {.unnumbered}

一般来说，不要求你重现理论推导，但有兴趣的同学可能想了解 AR(1) 理论性质的推导。

模型的代数表达式如下：

$$x_t = \delta + \phi_1x_{t-1}+w_t$$

**假设**

- $w_t \overset{iid}{\sim} N(0, \sigma^2_w)$，即误差独立地服从均值为 0、方差恒定的正态分布。
- 误差 $w_t$ 的性质与 $x_t$ 相互独立。
- 序列 $x_1, x_2, \ldots$ 是（弱）平稳的。平稳 AR(1) 模型的一个要求是 $|\phi_1|<1$。下文将说明其原因。

**均值**

$$\begin{aligned}E(x_t) &= E(\delta + \phi_1x_{t-1}+w_t)\\ &= E(\delta) + E(\phi_1x_{t-1}) + E(w_t)\\ &= \delta + \phi_1E(x_{t-1}) + 0\end{aligned}$$

由平稳性假设，$E(x_t) = E(x_{t-1})$。令 $\mu$ 表示这一公共均值。于是 $\mu = \delta + \phi_1\mu$。解出 $\mu$ 得

$$\mu = \dfrac{\delta}{1-\phi_1}$$

**方差**

由误差与 $x$ 的取值相互独立，

$$\begin{aligned}\text{Var}(x_t) &= \text{Var}(\delta)+\text{Var}(\phi_1 x_{t-1})+\text{Var}(w_t) \\ &= \phi_1^2 \text{Var}(x_{t-1})+\sigma^2_w\end{aligned}$$

由平稳性假设，$\text{Var}(x_t) = \text{Var}(x_{t-1})$。将 $\text{Var}(x_{t-1})$ 替换为 $\text{Var}(x_t)$，再解出 $\text{Var}(x_t)$。因为 $\text{Var}(x_t)>0$，所以必有 $(1-\phi^2_1)>0$，从而 $|\phi_1|<1$。

### 自相关函数（ACF） {.unnumbered}

首先，假定数据均值为 0；当 $\delta=0$ 时就是如此，此时 $x_t=\phi_1x_{t-1}+w_t$。在实践中并非必须如此，但这样可以使问题简化。方差、协方差与相关系数的取值不受均值具体取值的影响。

令 $y_h = E( x_t x_{t + h }) = E ( x_t x_{t -h})$，表示相隔 $h$ 个时间单位的观测之间的协方差（当均值为 0 时）。令 $\rho_h$ 表示相隔 $h$ 个时间单位的观测之间的相关系数。

#### 相隔一个时间单位的观测之间的协方差与相关系数 {.unnumbered}

$$\begin{aligned}\gamma_1 &= \text{E}(x_t x_{t+1})\\ &= \text{E}(x_t(\phi_1 x_t + w_{t+1}))\\ &= \text{E}(\phi_1 x_t^2 + x_t w_{t+1})\\ &=\phi_1 \text{Var}(x_t)\end{aligned}$$

$$\rho_1 = \dfrac{\text{Cov}(x_t, x_{t+1})}{\text{Var}(x_t)} = \dfrac{\phi_1 \text{Var}(x_t)}{\text{Var}(x_t)} = \phi_1$$

#### 相隔 $h$ 个时间单位的观测之间的协方差与相关系数 {.unnumbered}

为求协方差 $\gamma_h$，将 $x_t$ 的模型两边同乘 $x_{t-h}$，再取期望。

$$\begin{aligned}x_t &= \phi_1x_{t-1}+w_t\\ x_{t-h}x_t &= \phi_1x_{t-h}x_{t-1}+x_{t-h}w_t\\ E(x_{t-h}x_t) &= E(\phi_1x_{t-h}x_{t-1})+E(x_{t-h}w_t)\\ \gamma_h &= \phi_1 \gamma_{h-1}\end{aligned}$$

若从 $\gamma_1$ 出发递归向前推进，可得 $\gamma_h = \phi^h_1 \gamma_0$。根据定义，$\gamma_0 = \text{Var}(x_t)$，因此 $\gamma_h = \phi^h_1\text{Var}(x_t)$。相关系数为

$$\rho_h = \dfrac{\gamma_h}{\text{Var}(x_t)}=\dfrac{\phi_1^h \text{Var}(x_t)}{\text{Var}(x_t)} =\phi_1^h$$

## 1.3 第 1.1 节与第 1.2 节两个示例的 R 代码 {.unnumbered}

### 例 1.1——使用 R {.unnumbered}

地震数据示例涉及全球每年震级超过 7.0 级的地震次数。对于地震数据，我们识别出一个 AR(1) 模型（一阶自回归模型），估计了该模型，并评估了残差。下面的 R 代码可以完成这些任务。第一行从名为 [quakedata.txt](https://online.stat.psu.edu/stat510/data_files/quakedata.txt) 的文件中读入数据。数据在文件中按时间顺序从左到右排列。如果下载该文件，应将其下载到为存放课程数据而创建的文件夹中。然后在 R 中把工作目录切换到该文件夹。

下面的命令包含说明性注释，注释以 # 符号开头。这些注释不必输入，命令照样可以运行。

```r
x <-scan("data_files/quakes.dat")
x=ts(x) #this makes sure R knows that x is a time series
plot(x, type="b") #time series plot of x with points marked as "o"
library(astsa) # See note 1 below
lag1.plot(x,1) # Plots x versus lag 1 of x.
acf(x, xlim=c(1,19)) # Plots the ACF of x for lags 1 to 19
xlag1=lag(x,-1) # Creates a lag 1 of x variable. See note 2
y=cbind(x,xlag1) # See note 3 below
ar1fit=lm(y[,1]~y[,2])  # Does regression, stores results in an R object named ar1fit
summary(ar1fit) # This lists the regression results
plot(ar1fit$fit,ar1fit$residuals)  # plot of residuals versus fits
acf(ar1fit$residuals, xlim=c(1,18)) # ACF of the residuals for lags 1 to 18 
```

> **注意！**
>
> 1. astsa 库调用的是由本教材作者之一（Stoffer）编写的 R 脚本。在我们的程序中，`lag1.plot` 命令就是该脚本的一部分。关于该库的更多信息，可参阅教材网站上的 [ASTSA R 包](https://github.com/nickpoison/astsa/blob/master/NEWS.md)。在加载 `library` 语句中的命令之前，必须先安装 astsa 包。安装 R 时并不会包含所有可用包（[CRAN R Project Web Packages](https://cran.r-project.org/web/packages/)）。只需运行一次 `install.packages("astsa")`。在后续会话中，仅用 `library` 命令即可将这些命令载入当前会话。
> 2. 注意 `xlag1=lag(x,−1)` 中滞后值为负数。在 R 中向过去滞后，要使用负的滞后值。
> 3. 这一点有些微妙。不知出于什么原因，R 必须把一个变量与其滞后变量绑定在一起，滞后变量才能与原变量保持正确的对应关系。`cbind` 和 `ts.intersect` 两条命令都能完成这一任务。在上面的代码中，滞后变量与原变量分别成为名为 y 的矩阵的第一列和第二列。回归命令（`lm`）使用 y 的这两列作为回归中的响应变量和预测变量。

> **一般注记！**
>
> 如果包含引号的命令从课程笔记复制粘贴到 R 后不能运行，可尝试在 R 中直接键入该命令。

R 给出的结果如下。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-14-r-quakes-timeseries.png" alt="图 1.14：地震序列的时间序列图" caption="图 1.14：地震序列的时间序列图" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-15-r-quakes-lag1-plot.png" alt="图 1.15：地震序列的 $x$ 对其滞后 1 期值的图" caption="图 1.15：地震序列的 $x$ 对其滞后 1 期值的图" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-16-r-quakes-acf.png" alt="图 1.16：地震序列的 ACF" caption="图 1.16：地震序列的 ACF" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-17-r-quakes-residual-vs-fits.png" alt="图 1.17：地震数据 AR(1) 回归的残差对拟合值图" caption="图 1.17：地震数据 AR(1) 回归的残差对拟合值图" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l01-fig-1-18-r-quakes-residual-acf.png" alt="图 1.18：AR(1) 回归残差的 ACF" caption="图 1.18：AR(1) 回归残差的 ACF" >}}

回归结果：

```text
Call:
lm(formula = y[, 1] ~ y[, 2])

Residuals:
    Min      1Q  Median      3Q     Max 
-17.666  -3.901  -0.351   3.050  17.138 

Coefficients:
            Estimate Std. Error t value Pr(>|t|)    
(Intercept)  9.19070    1.81924   5.052 2.08e-06 ***
y[, 2]       0.54339    0.08528   6.372 6.47e-09 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 6.122 on 96 degrees of freedom
  (2 observations deleted due to missingness)
Multiple R-squared:  0.2972,    Adjusted R-squared:  0.2899 
F-statistic:  40.6 on 1 and 96 DF,  p-value: 6.471e-09
```

### 例 1.4——使用 R {.unnumbered}

例 1.4 涉及洛杉矶县每周心血管疾病死亡率。我们用一阶差分来消除线性趋势，并判定一阶差分可能具有 AR(1) 模型。

下载数据：[cmort.txt](https://online.stat.psu.edu/stat510/data_files/cmort.txt)

下面是分析所用的 R 命令。同样，这些命令用 #comment 进行注释。

```r
mort <- read.table("data_files/cmort.txt", header = TRUE, sep = "\t")
plot(mort, type="o") # plot of mortality rate
mort=ts(mort)
mortdiff=diff(mort,1) # creates a variable = x(t) – x(t-1)
plot(mortdiff,type="o") # plot of first differences
acf(mortdiff,xlim=c(1,24)) # plot of first differences, for 24 lags
mortdifflag1=lag(mortdiff,-1)
y=cbind(mortdiff,mortdifflag1) # bind first differences and lagged first differences
mortdiffar1=lm(y[,1]~y[,2]) # AR(1) regression for first differences
summary(mortdiffar1) # regression results
acf(mortdiffar1$residuals, xlim = c(1,24)) # ACF of residuals for 24 lags. 
```

如果你愿意，不妨自己尝试运行这些代码并查看输出。
