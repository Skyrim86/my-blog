## 概述 {.unnumbered}

本课开始介绍两个时间序列之间的回归。

### 学习目标 {.unnumbered}

完成本课后，你应当能够：

1. 识别何时以及如何对具有时间序列结构的残差进行调整
2. 估计调整后的截距与斜率
3. 解释互相关函数
4. 识别并解释传递函数模型

## 8.1 带自回归误差的线性回归模型 {.unnumbered}

当我们使用时间序列变量进行回归时，误差（残差）通常具有时间序列结构。这违背了普通最小二乘回归中误差相互独立这一通常假设。其后果是：如果忽略误差的时间序列结构，系数估计值及其标准误都将是错误的。

不过，当误差具有 AR 结构时，可以对回归系数估计值及其标准误进行调整。更一般地，当误差具有一般的 ARIMA 结构时，我们也能够进行调整。

### 带 AR 误差的回归模型 {.unnumbered}

假设 $y_t$ 和 $x_t$ 是时间序列变量。带自回归误差的简单线性回归模型可以写成

$$y_{t} =\beta_{0}+\beta_{1}x_{t}+\epsilon_{t}$$

其中 $\epsilon_t = \phi_{1}\epsilon_{t-1}+\phi_{2}\epsilon_{t-2}+ \cdots + w_t$，且 $w_t \sim \text{iid}\; N(0, \sigma^2)$。

若令 $\Phi(B)=1-\phi_{1}B- \phi_{2}B^2 - \cdots$，则误差的 AR 模型可以写成

$$\Phi(B)\epsilon_{t}=w_{t}.$$

若假定逆算子 $\Phi^{-1}(B)$ 存在，则 $\epsilon_{t}=\Phi^{-1}(B)w_{t}$。

因此，模型可以写成

$$y_t =\beta_{0} +\beta_{1}x_{t} + \Phi^{-1}(B)w_{t},$$

其中 $w_{t}$ 是通常的白噪声序列。

> **注意！** 这也可以推广到多元线性回归结构。方程右侧可以有多个 x 变量（时间序列）。每个 x 变量都按下面描述的方式进行调整。

#### 检验这一模型是否有必要 {.unnumbered}

1. 先做普通回归，并保存残差。
2. 分析残差的时间序列结构，判断它们是否具有 AR 结构。
3. 如果普通回归的残差看起来具有 AR 结构，就估计这个模型，并诊断模型是否合适。

#### Cochrane-Orcutt 方法的理论 {.unnumbered}

带 AR 误差的简单回归模型可以写成

$$(1) \;\;\; y_t =\beta_0 +\beta_1x_t + \Phi^{-1}(B)w_{t}$$

$\Phi(B)$ 给出误差的 AR 多项式。

若把方程各项都乘以 $\Phi(B)$，得到

$$\Phi(B)y_t = \Phi(B)\beta_0 +\beta_1\Phi(B)x_t + w_t$$

- 令 $y^{*}_{t} =\Phi(B)y_{t} = y_{t} - \phi_{1}y_{t-1} - \cdots - \phi_{p}y_{t-p}$
- 令 $x^{*}_{t} =\Phi(B)x_{t} = x_{t} - \phi_{1}x_{t-1} - \cdots - \phi_{p}x_{t-p}$
- 令 $\beta^{*}_{0} =\Phi(B)\beta_{0} = (1 - \phi_{1} - \cdots - \phi_{p})\beta_{0}$

> **注意！** 在刚才给出的最后一个式子中，$\beta_{0}$ 是一个不随时间变化的未知常数，因此它不受任何后移操作的影响。这就是那个式子中没有应用 B 运算的原因。

利用刚定义的各项，模型可以写成

$$(2) \;\;\; y^*_t =\beta^*_0 +\beta_1x^*_t + w_{t}$$

记住 $w_t$ 是白噪声序列，因此这只是一个通常的简单回归模型。

我们利用模型 (2) 的结果，迭代地调整模型 (1) 中系数的估计值。

- 模型 (2) 中估计出的斜率 $\widehat{\beta}_1$ 就是模型 (1) 中调整后的斜率估计值（并且该模型给出的斜率标准误也是正确的）。
- 为调整模型 (1) 中截距 $\beta_0$ 的估计值，利用关系 $\beta^*_0=(1 - \phi_{1} - \cdots - \phi_{p})\beta_{0}$，可得 $\widehat{\beta}_0=\dfrac{\widehat{\beta}^*_0}{1 - \widehat{\phi}_{1} - \cdots - \widehat{\phi}_{p}}.$

$\widehat{\beta}_0$ 的标准误为

$$s.e.( \widehat{\beta}_0) =\dfrac {s.e. ( \widehat{\beta}^{*}_{0})} {1 - \widehat{\phi}_{1} - \cdots - \widehat{\phi}_{p}}.$$

这一方法归功于 Cochrane 和 Orcutt（1949），并重复进行直到估计值收敛，即在相邻迭代之间观察到估计值的差异非常小。

#### 补充说明 {.unnumbered}

对于更高阶的 AR，调整变量以相同方式并纳入更多滞后项来计算。例如，假设发现残差具有 AR(2) 结构，估计系数为 0.9 和 -0.2。那么用于调整回归的 y 变量和 x 变量为

$$y^{*}_{t} = y_{t} - 0.9y_{t-1}+0.2y_{t-2}$$

$$x^{*}_{t} = x_{t} - 0.9x_{t-1}+0.2x_{t-2}$$

**例 8.1（经济度量）** 序列中有 $n = 76$ 个年度观测值。假设 x 是某国的领先经济指标（预测变量），y 是该国经济状况的一种度量。下图展示了 76 年间 x 与 y 的关系。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-1.png" alt="图 8.1：经济状态度量与领先经济指标的散点图（n = 76）" caption="图 8.1：经济状态度量与领先经济指标的散点图（n = 76）" >}}

假设我们要估计同一时刻 y 与 x 之间的线性回归关系。

#### 步骤 1 {.unnumbered}

估计普通回归模型。R 的结果为：

```text
                Estimate Std. Error    t value      Pr(>|t|)
(Intercept) 36001.842384 71.5206100 503.377172 1.522931e-132
x               1.609842  0.2023281   7.956593  1.564697e-11
```

（这里未显示，但值得注意的是，在这个回归中 trend=time(x) 不显著，并且 x 不随时间变化。）

#### 步骤 2 {.unnumbered}

考察残差的 AR 结构。下面是残差的 ACF 与 PACF。第 1 步的误差看起来具有 AR(1) 结构。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-2.png" alt="图 8.2：例 8.1 普通回归残差的 ACF 与 PACF" caption="图 8.2：例 8.1 普通回归残差的 ACF 与 PACF" >}}

#### 步骤 3 {.unnumbered}

估计 AR 系数（并确认 AR 模型确实能拟合这些残差）。在本例中，AR(1) 系数的 R 估计值为 0.6488。

```text
<><><><><><><><><><><><><><>
 
Coefficients: 
    Estimate     SE t.value p.value
ar1   0.6488 0.0875  7.4136       0

sigma^2 estimated as 378.0578 on 75 degrees of freedom 
 
AIC = 8.832745  AICc = 8.833456  BIC = 8.89408 
 
```

模型诊断（此处未展示）没有问题。

#### 步骤 4 {.unnumbered}

计算用于调整回归的变量：

$$x^{*}_{t} = x_{t} - 0.6488x_{t-1}$$

$$y^{*}_{t} = y_{t} - 0.6488y_{t-1}$$

#### 步骤 5 {.unnumbered}

使用普通回归估计模型 $y^*_t = \beta^*_0 + \beta_1 x^*_t +w_t.$ 在本例中，结果为

```text
                Estimate Std. Error   t value      Pr(>|t|)
(Intercept) 12641.293556 14.7592834 856.49779 7.753604e-148
xnew            1.635378  0.1174221  13.92735  3.029353e-22
```

斜率估计值（1.64）及其标准误（0.1174）是原模型的调整后估计值。

原模型截距的调整估计值为 $12640/(1-0.6488) = 35990.$ 截距估计的标准误为 $14.76/(1-0.6488) = 42.03.$

将此过程迭代至估计值收敛，得到原模型的调整后斜率估计值为 1.635，标准误为 0.11805。

因此，我们估计出的 $y_t$ 与 $x_t$ 之间的关系为

$$y_t = 35995 + 1.635x_t$$

误差的估计关系为 $e_t = 0.6384 e_{t-1} + w_t.$

> **注意！** 预测的 y 是当前时刻 x 与前一期残差的线性函数。

#### R 程序 {.unnumbered}

下载以下代码所用数据：（[econpredictor.dat](https://online.stat.psu.edu/stat510/data_files/econpredictor.dat)）、（[econmeasure.dat](https://online.stat.psu.edu/stat510/data_files/econmeasure.dat)）

```r
x=ts(scan("econpredictor.dat"))
y=ts(scan("econmeasure.dat"))
plot.ts(x,y,xy.lines=F,xy.labels=F)

regmodel=lm(y~x)
summary(regmodel)
acf2(residuals(regmodel))

ar1res = sarima (residuals(regmodel), 1,0,0, no.constant=T) #AR(1)
xl = ts.intersect(x, lag(x,-1)) # Create matrix with x and lag 1 x as elements
xnew=xl[,1] - 0.6488*xl[,2] # Create x variable for adjustment regression
yl = ts.intersect(y,lag(y,-1)) # Create matrix with y and lag 1 y as elements
ynew=yl[,1]-0.6488*yl[,2] # Create y variable for adjustment regression

adjustreg = lm(ynew~xnew) # Adjustment regression
summary(adjustreg)
acf2(residuals(adjustreg))

install.packages("orcutt") #The orcutt package was discontinued in R.  We will discuss this part of the code further in the assignments for this lesson.
library(orcutt)
cochrane.orcutt(regmodel)
summary(cochrane.orcutt(regmodel))
```

Cohrane-Orcutt 方法的一个潜在问题是，残差平方和并不总是被最小化。因此，下面按照教材介绍一种更现代的方法。

### 带 ARIMA 误差的回归模型 {.unnumbered}

#### 用最大似然估计调整后回归模型的系数 {.unnumbered}

这里使用的方法取决于所用软件。在 R 中（使用 `gls` 和 `arima`）以及在 SAS 中（使用 `PROC AUTOREG`），可以指定误差具有 ARIMA 结构的回归模型。对于包含回归与基本时间序列过程的软件包，使用迭代过程确定调整后的回归系数估计值及其标准误相对容易。请记住，其目的是针对残差具有 ARIMA 结构这一事实，对“普通”回归估计进行调整。

#### 实施过程 {.unnumbered}

基本步骤如下：

##### 步骤 1 {.unnumbered}

使用普通最小二乘回归估计模型 $y_t =\beta_0 +\beta_1t + \beta_2x_t + \epsilon_t$

> **注意！** 我们用 $\beta_0 + \beta_1t$ 对潜在的时间趋势建模；如果 x 与时间 $t$ 高度相关，可能需要先对 x 去趋势。教材第 2.2 节讨论了去趋势问题。

##### 步骤 2 {.unnumbered}

考察第 1 步模型的样本残差是否具有 ARIMA 结构（如果存在）。

##### 步骤 3 {.unnumbered}

如果残差确实具有 ARIMA 结构，则使用最大似然法，并在对残差作 ARIMA 估计的同时联合估计回归模型。

##### 步骤 4 {.unnumbered}

考察第 3 步模型的样本残差是否具有 ARIMA 结构（如果存在）。如果残差为白噪声，则模型完成；否则继续调整误差的 ARIMA 模型，直到残差为白噪声。

**例 8.2（模拟）** 下图展示了 100 个年度观测中模拟预测变量 x 与响应 y 之间的关系。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-3.png" alt="图 8.3：模拟预测变量 x 与响应 y 的散点图（100 个年度观测）" caption="图 8.3：模拟预测变量 x 与响应 y 的散点图（100 个年度观测）" >}}

假设我们要估计同一时刻 y 与 x 之间的线性回归关系。

#### 步骤 1：估计普通回归模型 {.unnumbered}

R 的结果为：

```text
Coefficients:
```

```text
               Estimate Std. Error    t value     Pr(>|t|)
(Intercept) 57.76368214 3.84725610 15.0142545 4.816492e-27
trend        0.03449701 0.09415713  0.3663771 7.148816e-01
x            0.41798042 0.18859164  2.2163253 2.900638e-02
```

```text
Signif. codes: 0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

```text
Residual standard error: 1.774368 on 97 degrees of freedom
```

```text
Multiple R-squared: 0.9416116
```

```text
Adjusted R-squared: 0.9404078
```

```text
F-statistic: 782.1452 on 2 and 97 DF, p-value: NA 
```

趋势不显著，但我们注意到 x 也随时间增加，并且与时间高度相关，r = .998。为减少 x 与 t 之间的多重共线性，可以对 x 去趋势，并考察 y 对去趋势后的 x（即 dtx）与时间 t 的回归。现在的回归结果为：

```text
Coefficients:
```

```text
              Estimate  Std. Error    t value      Pr(>|t|)
(Intercept) 66.2535494 0.357551977 185.297674 1.673616e-125
trend        0.2427347 0.006146899  39.488963  1.410780e-61
dtx          0.4179804 0.188591638   2.216325  2.900638e-02
```

```text
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

```text
Residual standard error: 1.774368 on 97 degrees of freedom
```

```text
Multiple R-squared: 0.9416116
```

```text
Adjusted R-squared: 0.9404078 
```

```text
F-statistic: 782.1452 on 2 and 97 DF, p-value: NA 
```

#### 步骤 2：考察残差的 ARIMA 结构 {.unnumbered}

下面是残差的 ACF 与 PACF。由于 ACF 和 PACF 都在出现尖峰后截尾，我们应该比较 AR(1)、MA(1) 和 ARIMA(1,0,1)。在笔记中，我们将继续采用 MA(1) 模型。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-4.png" alt="图 8.4：例 8.2 残差的 ACF 与 PACF" caption="图 8.4：例 8.2 残差的 ACF 与 PACF" >}}

#### 步骤 3：估计残差具有 MA(1) 结构的调整后模型（并确保 MA 模型确实能拟合残差） {.unnumbered}

在本例中，模型的 R 估计为

```text
<><><><><><><><><><><><><><>
 
Coefficients: 
          Estimate     SE  t.value p.value
ma1         0.4551 0.0753   6.0475  0.0000
intercept  66.2633 0.4489 147.6059  0.0000
trend       0.2423 0.0077  31.4466  0.0000
dtx         0.4364 0.1421   3.0711  0.0028

sigma^2 estimated as 2.380735 on 96 degrees of freedom 
 
AIC = 3.807608  AICc = 3.811818  BIC = 3.937866 
 
```

因此，我们估计出的 $y_t$ 与 $x_t$ 之间的关系为

$$y_t = 66.26 + 0.24t + 0.44dtx_t + e_t$$

误差的估计关系为 $e_t = w_t + 0.46w_{t-1}$，其中 $w_t\sim\text{iid}\; N(0,\sigma^2).$

#### 步骤 4：模型诊断（此处未展示）表明模型拟合良好 {.unnumbered}

#### R 程序 {.unnumbered}

下载以下代码所用数据：（[l8.1.x.dat](https://online.stat.psu.edu/stat510/data_files/l8.1.x.dat)）、（[l8.1.y.dat](https://online.stat.psu.edu/stat510/data_files/l8.1.y.dat)）

```r
library(astsa)
x=ts(scan("l8.1.x.dat"))
y=ts(scan("l8.1.y.dat"))
plot(x,y, pch=20,main = "X versus Y")

trend = time(y)
regmodel=lm(y~trend+x) # first ordinary regression.
dtx = residuals(lm (x~time(x)))
regmodel= lm(y~trend+dtx) # first ordinary regression with detrended x, dtx.
summary(regmodel) # This gives us the regression results
acf2(resid(regmodel)) # ACF and PACF of the residuals

adjreg = sarima (y, 0,0,1, xreg=cbind(trend, dtx)) # This is the adjustment regression with MA(1) residuals
adjreg # Results of adjustment regression. White noise should be suggested.
acf2(resid(adjreg$fit))

library(nlme)
summary(gls(y ~ dtx+trend, correlation = corARMA(form = ~ 1,p=0,q=1))) #For comparison
```

**例 8.3（冰川纹泥）** 请注意，在这个例子中，由于我们面对的是单变量时间序列，使用 ARIMA 模型可能效果更好；但为了说明问题，我们仍采用本笔记的方法。我们分析教材例 2.5 中描述的冰川纹泥（glacial varve）数据。响应变量衡量的是约 11,800 年前冰川春季融化所留下的砂与粉砂沉积物（纹泥，varve）的厚度。数据是马萨诸塞州某地自 11,834 年前开始、跨度 455 年的纹泥厚度年度估计值。数据存在方差非常数问题和离群值问题，因此可以尝试对数变换，希望稳定方差并减弱离群值的影响。下面是 log10 序列的时间序列图。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-5.png" alt="图 8.5：冰川纹泥厚度的 log10 时间序列" caption="图 8.5：冰川纹泥厚度的 log10 时间序列" >}}

图中呈现出曲线模式，因此尝试普通回归模型

$$\text{log}_{10} y = \beta_0 + \beta_1 (t-\bar{t}) + \beta_2(t-\bar{t})^2 + \epsilon,$$

其中 $t$ 为编号 1, 2, …, 455 的年份。

对时间变量中心化，使模型中线性项与二次项的估计不相关。用 R 得到的回归结果为：

```text

Call:
lm(formula = lvarve ~ trend + trend2)

Residuals:
     Min       1Q   Median       3Q      Max 
-0.68884 -0.12418  0.01212  0.13195  0.74037 

Coefficients:
             Estimate Std. Error t value Pr(>|t|)    
(Intercept) 1.220e+00  1.502e-02   81.19   <2e-16 ***
trend       9.047e-04  7.626e-05   11.86   <2e-16 ***
trend2      8.283e-06  6.491e-07   12.76   <2e-16 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 0.2137 on 452 degrees of freedom
Multiple R-squared:  0.4018,    Adjusted R-squared:  0.3991 
F-statistic: 151.8 on 2 and 452 DF,  p-value: < 2.2e-16
```

该模型残差的自相关函数与偏自相关函数如下。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-6.png" alt="图 8.6：例 8.3 普通回归残差的 ACF 与 PACF" caption="图 8.6：例 8.3 普通回归残差的 ACF 与 PACF" >}}

与例 1 类似，这些模式可以解释为 ARIMA(1,0,1)、AR(1) 或 MA(1)。我们将选择 AR(1)——这在很大程度上是为了展示例 2 中 MA(1) 之外的一种替代做法。

AR(1) 的 ARIMA 结果为：

```text
<><><><><><><><><><><><><><>
 
Coefficients: 
          Estimate     SE t.value p.value
ar1         0.2810 0.0466  6.0290  0.0000
intercept   1.2202 0.0202 60.2954  0.0000
trend       0.0009 0.0001  8.0967  0.0000
trend2      0.0000 0.0000  0.1681  0.8666

sigma^2 estimated as 0.04175655 on 451 degrees of freedom 
 
AIC = -0.315863  AICc = -0.3156676  BIC = -0.270585 
 
```

```text
NULL
```

检查诊断：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-7.png" alt="图 8.7：例 8.3 AR(1) 误差模型的残差诊断图" caption="图 8.7：例 8.3 AR(1) 误差模型的残差诊断图" >}}

该估计模型残差的自相关函数与偏自相关函数没有显著值。拟合看起来令人满意，因此我们把这些结果作为最终模型。估计的模型为

$$\text{log}_{10}y =1.22018 + 0.0009029(t - \bar{t}) + 0.00000826(t - \bar{t})^2,$$

其中误差满足 $e_t = 0.2810 e_{t-1} +w_t$，且 $w_t \sim \text{iid} \; N(0,\sigma^2).$

> **注意！** 预测的 y 是时间与前一期残差的线性函数。

#### R 程序 {.unnumbered}

数据位于第 8 周文件夹中的 varve.dat，因此你可以复现这一分析，或与残差采用 MA(1) 的结果进行比较。

```r
library(astsa)
varve=scan("varve.dat")
varve=ts(varve[1:455])
lvarve=log(varve,10)
trend = time(lvarve)-mean(time(lvarve))
trend2=trend^2
regmodel=lm(lvarve~trend+trend2) # first ordinary regression.
summary(regmodel)
acf2(resid(regmodel))
adjreg = sarima (lvarve, 1,0,0, xreg=cbind(trend,trend2)) #AR(1) for residuals
adjreg #Note that the squared trend is not significant, but should be kept for diagnostic purposes.
adjreg$fit$coef #Note that R actually prints 0’s for trend2 because the estimates are so small. This command prints the actual values.
```

## 8.2 互相关函数与滞后回归 {.unnumbered}

这里考虑的基本问题是描述两个时间序列之间的关系并对其建模。

在两个时间序列（$y_{t}$ 与 $x_{t}$）的关系中，序列 $y_{t}$ 可能与 x 序列的过去滞后值相关。**样本互相关函数**（sample cross correlation function, CCF）有助于识别 x 变量的哪些滞后值可能是 $y_{t}$ 的有用预测变量。

在 R 中，样本 CCF 定义为 $x_{t+h}$ 与 $y_{t}$ 之间样本相关系数的集合，h = 0, ±1, ±2, ±3, 等等。$h$ 为负值时，表示 x 变量在时刻 $t$ 之前某个时间与时刻 $t$ 的 y 变量之间的相关。例如，考虑 $h$ = −2。此时 CCF 值给出 $x_{t-2}$ 与 $y_{t}$ 之间的相关。

- 当一个或多个 $x_{t+h}$（$h$ 为负）是 $y_{t}$ 的预测变量时，有时说 **x 领先 y**。
- 当一个或多个 $x_{t+h}$（$h$ 为正）是 $y_{t}$ 的预测变量时，有时说 **x 滞后于 y**。

在某些问题中，目标可能是识别哪个变量领先、哪个变量滞后。不过，在我们考虑的许多问题中，会把 x 变量视为 y 变量的领先变量，因为我们希望用 x 变量的值预测 y 的未来值。

因此，我们通常关注 CCF 图上 $h$ 为负值时的情形。

> **Minitab 用户请注意！** Minitab 计算的样本 CCF 是 $x_{t}$ 与 $y_{t+h}$ 之间样本相关系数的集合。因此，图中“x 领先 y”的一侧对应 $h$ 为正的情况，即 x 在时间上先于 y 出现。

### 传递函数模型 {.unnumbered}

在**完整传递函数模型**（full transfer function model）中，我们把 $y_{t}$ 建模为 $y_{t}$ 的过去滞后值以及 x 变量的当前与过去滞后值的可能函数。我们通常还会对 x 变量的时间序列结构建模。这些内容将在下周讨论。本周只看如何用 CCF 识别一些相对简单的回归结构来为 $y_{t}$ 建模。

### R 中的样本 CCF {.unnumbered}

CCF 命令为

```r
ccf(x-variable name, y-variable name)
```

如果希望指定显示多少个滞后，把该数字作为命令的一个参数加入。例如，`ccf(x,y, 50)` 将给出 $h$ = 0, ±1, …, ±50 的 CCF。

**例 8.4（南半球的南方涛动指数与鱼类种群）** 教材描述了称为南方涛动指数（Southern Oscillation Index, SOI）的天气度量与“补充量”（recruitment，南半球鱼类种群的一种度量）之间的关系。数据是 $n = 453$ 个月的月度估计值。我们把 SOI 视为 recruit 的潜在预测变量。

数据位于两个不同的文件中。下面的 CCF 是用以下命令生成的：

```r
soi= scan("soi.dat")
rec = scan("recruit.dat")
soi=ts (soi)
rec = ts(rec)
ccf (soi, rec) 
```

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-8.png" alt="图 8.8：SOI 与 recruit 的样本互相关函数" caption="图 8.8：SOI 与 recruit 的样本互相关函数" >}}

最显著的互相关出现在 $h = -10$ 至 $h = -4$ 左右的范围内。从图上很难读出确切的滞后值，因此可以把 CCF 的结果赋给一个对象名，然后列出对象内容。下面两条命令可为我们的例子做到这一点。

```r
ccfvalues = ccf(soi,rec)
ccfvalues
```

输出显示了每个滞后处与 $(y_t)$ 的相关，即 $(x_{t+h})$ 中的 $(h)$：

```text

Autocorrelations of series 'X', by lag

   -23    -22    -21    -20    -19    -18    -17    -16    -15    -14    -13 
 0.235  0.125  0.000 -0.108 -0.198 -0.253 -0.222 -0.149 -0.092 -0.076 -0.103 
   -12    -11    -10     -9     -8     -7     -6     -5     -4     -3     -2 
-0.175 -0.267 -0.369 -0.476 -0.560 -0.598 -0.599 -0.527 -0.297 -0.146 -0.042 
    -1      0      1      2      3      4      5      6      7      8      9 
 0.011  0.025 -0.013 -0.086 -0.154 -0.228 -0.259 -0.232 -0.144 -0.017  0.094 
    10     11     12     13     14     15     16     17     18     19     20 
 0.154  0.174  0.162  0.118  0.043 -0.057 -0.129 -0.156 -0.131 -0.049  0.060 
    21     22     23 
 0.147  0.184  0.206 
```

在 $h$ = -5、-6、-7 和 -8 处有几乎相等的最大值，并且从该峰值向两侧逐渐减小。

> **注意！** 这一区域的相关为负，表明高于平均水平的 SOI 可能导致约 6 个月后低于平均水平的 “recruit” 值；而低于平均水平的 SOI 则与约 6 个月后可能高于平均水平的 recruit 值相关联。

#### 散点图 {.unnumbered}

在我们一直使用的 `astsa` 库中，Stoffer 包含了一个脚本，用于生成 $y_t$ 对 $x_{t+h}$ 的散点图，其中负的 $h$ 从 0 一直回溯到所指定的滞后。命令是 `lag2.plot`。

命令 `lag2.plot (soi, rec, 10)` 的结果如下。每幅图中，（recruit）变量位于纵轴，SOI 的某个过去滞后值位于横轴。每幅图上都给出了相关系数值。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-9.png" alt="图 8.9：recruit 与 SOI 各滞后值的散点图" caption="图 8.9：recruit 与 SOI 各滞后值的散点图" >}}

#### 回归模型 {.unnumbered}

基于这些数据的 CCF 和滞后散点图，可以尝试很多模型。为演示起见，我们首先尝试一个多元回归，其中 $y_t$（recruit 变量）是 SOI 变量过去滞后 5、6、7、8、9 和 10 的线性函数。这个模型效果相当好。下面是一些 R 输出。所有系数在统计上都显著，R 方约为 62%。

不过，正如回归输出之后的图所示，残差具有 AR(2) 结构。我们可以尝试用 8.1 节描述的方法对此进行调整，但我们将采用一种不同的方法，稍后在展示输出之后说明。

```text

Call:
lm(formula = rec ~ soilag5 + soilag6 + soilag7 + soilag8 + soilag9 + 
    soilag10, data = alldata)

Residuals:
    Min      1Q  Median      3Q     Max 
-69.199 -11.593   1.143  12.946  34.494 

Coefficients:
            Estimate Std. Error t value Pr(>|t|)    
(Intercept)  69.2743     0.8703  79.601  < 2e-16 ***
soilag5     -23.8255     2.7657  -8.615  < 2e-16 ***
soilag6     -15.3775     3.1651  -4.858 1.65e-06 ***
soilag7     -11.7711     3.1665  -3.717 0.000228 ***
soilag8     -11.3008     3.1664  -3.569 0.000398 ***
soilag9      -9.1525     3.1651  -2.892 0.004024 ** 
soilag10    -16.7219     2.7693  -6.038 3.33e-09 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 17.42 on 436 degrees of freedom
Multiple R-squared:  0.6251,    Adjusted R-squared:   0.62 
F-statistic: 121.2 on 6 and 436 DF,  p-value: < 2.2e-16
```

下一课将讨论更多解释 CCF 的方法。其中一个特征会被更详细地描述（并解释其“原因”）：CCF 中出现峰值随后逐渐衰减的模式，表明 y 变量的滞后 1 以及可能的滞后 2 值可能是有用的预测变量。

因此，我们的第 2 次回归模型尝试将 y 变量的滞后 1、滞后 2 值以及 x 变量的滞后 5 至 10 值作为线性预测变量。结果如下：

```text

Call:
lm(formula = rec ~ reclag1 + reclag2 + soilag5 + soilag6 + soilag7 + 
    soilag8 + soilag9 + soilag10, data = alldata)

Residuals:
    Min      1Q  Median      3Q     Max 
-52.467  -2.855  -0.043   3.107  28.421 

Coefficients:
             Estimate Std. Error t value Pr(>|t|)    
(Intercept)  11.43047    1.33384   8.570  < 2e-16 ***
reclag1       1.25702    0.04316  29.128  < 2e-16 ***
reclag2      -0.41946    0.04120 -10.182  < 2e-16 ***
soilag5     -21.19210    1.11838 -18.949  < 2e-16 ***
soilag6       9.77648    1.56238   6.257  9.4e-10 ***
soilag7      -1.19189    1.32247  -0.901   0.3679    
soilag8      -2.17345    1.30806  -1.662   0.0973 .  
soilag9       0.56520    1.30035   0.435   0.6640    
soilag10     -2.58630    1.19529  -2.164   0.0310 *  
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 7.034 on 434 degrees of freedom
Multiple R-squared:  0.9392,    Adjusted R-squared:  0.938 
F-statistic: 837.5 on 8 and 434 DF,  p-value: < 2.2e-16
```

R 方值已升至约 94%。并非所有样本系数都在统计上显著。虽然一次从模型中删去太多项是有风险的，但现在可以看到，在存在其他项的情况下，滞后 7 及以上并不是不可缺少的预测变量。让我们从模型中删去 SOI 的滞后 7、8、9，也许还有 10。你可能不赞同删去 SOI 的滞后 10，但我们仍会尝试，因为保留那样一个“游离”项显得有些奇怪。

因此，我们的第 3 次尝试是用 $y_t$ 自身的滞后 1、2 和 x 变量（SOI）的滞后 5、6 来预测 $y_t$。结果如下：

```text

Call:
lm(formula = rec ~ reclag1 + reclag2 + soilag5 + soilag6, data = alldata)

Residuals:
    Min      1Q  Median      3Q     Max 
-53.786  -2.999  -0.035   3.031  27.669 

Coefficients:
             Estimate Std. Error t value Pr(>|t|)    
(Intercept)   8.78498    1.00171   8.770  < 2e-16 ***
reclag1       1.24575    0.04314  28.879  < 2e-16 ***
reclag2      -0.37193    0.03846  -9.670  < 2e-16 ***
soilag5     -20.83776    1.10208 -18.908  < 2e-16 ***
soilag6       8.55600    1.43146   5.977 4.68e-09 ***
---
Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1

Residual standard error: 7.069 on 442 degrees of freedom
Multiple R-squared:  0.9375,    Adjusted R-squared:  0.937 
F-statistic:  1658 on 4 and 442 DF,  p-value: < 2.2e-16
```

所有样本系数都显著，R 方仍约为 94%。残差的 ACF 与 PACF 看起来相当好。在滞后 4 处有一个勉强显著的残差自相关，是否要为此担心尚可斟酌。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l08-fig-8-10.png" alt="图 8.10：第 3 个回归模型残差的 ACF 与 PACF" caption="图 8.10：第 3 个回归模型残差的 ACF 与 PACF" >}}

### 一些复杂情况 {.unnumbered}

CCF 的模式受到两个变量各自潜在时间序列结构以及每个序列趋势的影响。在绘制 CCF 之前，先去趋势和（或）考虑 x 变量的单变量 ARIMA 结构，通常（也许大多数情况下）是有帮助的。本周的作业中我们会稍作尝试，下周会更充分地讨论。

### R 代码 {.unnumbered}

下面是本讲义的完整 R 代码。`alldata=ts.intersect()` 命令保持所有滞后变量之间的正确对齐（并定义滞后变量）。`tryit=lm()` 命令指定各个回归模型，并把结果保存为命名对象。

下载以下代码所用数据：（[soi.dat](https://online.stat.psu.edu/stat510/data_files/soi.dat)）、（[recruit.dat](https://online.stat.psu.edu/stat510/data_files/recruit.dat)）

```r
library(astsa)
soi= scan("soi.dat")
rec = scan("recruit.dat")
soi=ts (soi)
rec = ts(rec)
ccfvalues =ccf (soi, rec)
ccfvalues
lag2.plot (soi, rec, 10)
alldata=ts.intersect(rec,reclag1=lag(rec,-1), reclag2=lag(rec,-2), soilag5 = lag(soi,-5),
soilag6=lag(soi,-6), soilag7=lag(soi,-7), soilag8=lag(soi,-8), soilag9=lag(soi,-9),
soilag10=lag(soi,-10))
tryit = lm(rec~soilag5+soilag6+soilag7+soilag8+soilag9+soilag10, data = alldata)
summary (tryit)
acf2(residuals(tryit))
tryit2 = lm(rec~reclag1+reclag2+soilag5+soilag6+soilag7+soilag8+soilag9+soilag10,
data = alldata)
summary (tryit2)
acf2(residuals(tryit2))
tryit3 = lm(rec~reclag1+reclag2+ soilag5+soilag6, data = alldata)
summary (tryit3)
acf2(residuals(tryit3))
```
