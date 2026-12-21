## 学习目标 {.unnumbered}

本课讨论 ARIMA 模型的两种变体——长记忆模型（分数差分）和阈值模型（机制转换模型）。

完成本课学习后，你应当能够：

1. 识别并解释简单的分数差分模型
2. 认识何时应取一阶差分而非分数差分
3. 识别并解释 ARFIMA 模型
4. 在时间序列的两个区间内应用不同的模型

## 13.1 长记忆模型与分数差分 {.unnumbered}

Shumway 和 Stoffer 的教材第 5.1 节简要介绍了“长记忆 ARMA”（long memory ARMA）模型。当序列的 ACF 向 0 缓慢衰减时，可能可以使用这类模型。

在这种情况下，通常的解决办法是考察序列的一阶差分。通常，一阶差分能够奏效的数据，其滞后 1 阶自相关往往相当接近 1。

> **注意！**
>
> 一阶差分的模型可以写成如下形式
>
> $$
> x_t - x_{t-1} = \text{AR and MA terms.}
> $$
>
> 这可以改写为
>
> $$
> x_t = x_{t-1} + \text{AR and MA terms.}
> $$

在这种表述中，我们有一个系数等于 1 的滞后 1 阶 AR 型项。这使原序列的一阶自相关接近 1。

然而，在某些情形下，我们可能看到一种持续的非零相关模式，而其起点——滞后 1 阶相关——并不接近 1。在这些情况下，包含“分数差分”（fractional differencing）的模型可能有用。一个使用分数差分的简单模型是

$$
(1-B)^dx_t = w_t
$$

其中 d 是满足 $|d| < .5$ 的值，$w_t$ 是通常的白噪声项。

在数学上，该模型可以展开为系数可能（非常）缓慢地趋向 0 的无穷阶 AR 模型。我们将略去这些细节（结果在教材中给出）。

在分数差分模型中，差分系数 d 是一个待估参数。R 包 `arfima` 可用于此。同样，表明该模型可能有用的一个迹象是：样本 ACF 缓慢衰减，而自相关并不是特别高。

教材中的例 5.1 考察了一个分数差分模型，所用的序列是地质测量指标纹泥（varve）的 n = 634 个（年度）值。纹泥是由融化冰川留下的砂和粉砂构成的沉积层。该数据的时间序列图如下。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-varve-series.png" alt="图 13.1：纹泥（varve）数据的时间序列图" caption="图 13.1：纹泥（varve）数据的时间序列图" >}}

由于存在一段变异性更极端的时期，作者建议对数据的对数进行分析。（这或许可以稳定方差。）

对数变换后序列的图如下：

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-log-varve-series.png" alt="图 13.2：对数变换后的纹泥数据时间序列图" caption="图 13.2：对数变换后的纹泥数据时间序列图" >}}

对数变换后数据的样本 ACF 显示出一种持续的中等偏高值的模式。这里同时给出 ACF 和 PACF。在教材第 3 章中，作者使用一阶差分，并探讨了 ARIMA(0,1,1) 与 ARIMA(1,1,1) 模型对这些数据的相对优劣。在第 5.1 节中，作者考察了一个分数差分模型。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-log-varve-acf-pacf.png" alt="图 13.3：对数变换后纹泥数据的 ACF 与 PACF" caption="图 13.3：对数变换后纹泥数据的 ACF 与 PACF" >}}

`arfima` 包给出差分参数的估计值为 $\widehat{d} = 0.373$。因此估计的模型是 $(1-B)^{.373}x_t = w_t$，其中 $x_t$ 是中心化后的对数变换序列。

如下残差的 ACF 与 PACF 所示，该模型对数据拟合良好。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-fractional-diff-residual-acf-pacf.png" alt="图 13.4：分数差分模型残差的 ACF 与 PACF（对数变换后的纹泥数据）" caption="图 13.4：分数差分模型残差的 ACF 与 PACF（对数变换后的纹泥数据）" >}}

#### 推广 {.unnumbered}

该模型可以推广到同时包含 AR 项、MA 项以及分数差分。这类模型称为 ARFIMA 模型。为识别 ARFIMA 模型，我们先使用简单分数差分模型 $(1-B)^dx_t = w_t$，然后考察该模型残差的 ACF 与 PACF。这类似于我们在对非平稳数据执行通常步骤时考察一阶差分的 ACF 与 PACF。`arfima` 包可用来拟合一般的 ARFIMA 模型。

#### 解释上的困难 {.unnumbered}

主要困难在于分数差分难以解释。它本质上是一种数学工具，用于把模型展开为高阶 AR 模型，使其自相关与序列 ACF 中持续的“长记忆”（long memory）模式相匹配。

### R 代码 {.unnumbered}

要运行以下代码，必须安装 `arfima` 包；强烈建议使用该包，而不是教材中所述的 `fracdiff` 包 [示例中使用的 R 代码 - tsa4](https://github.com/nickpoison/tsa4/blob/master/textRcode.md)。包在你的系统上安装好之后，就可以像使用 `astsa` 库那样，跳过安装步骤并使用 `library(arfima)`。

```r
varve = scan("varve.dat")
varve = ts(varve)
library(astsa)
install.packages("arfima")
library(arfima)

y = log(varve) - mean(log(varve)) # Center the logs
acf2(y) ## ACF and PACF of the data

## Estimate d:
varvefd = arfima(y)
summary(varvefd)
d = summary(varvefd)$coef[[1]][1]   #d = 0.3727
d   #prints the value of d to the screen
se.d = summary(varvefd)$coef[[1]][1,2]   #se = 0.0273
se.d   #prints the standard error of d to the screen

##Residuals

resids = resid(varvefd)[[1]] 
#resid(varvefd) is a list and [[1]] accesses the residuals as a vector 
plot.ts(resids)
acf2(resids)
```

## 13.2 阈值模型 {.unnumbered}

阈值模型（threshold models）用于统计学的多个不同领域，并不限于时间序列。其基本思想是：当某个变量的值超过一定阈值时，过程的行为可能不同。也就是说，当取值高于阈值与低于阈值时，可能适用不同的模型。例如，在药物毒理学应用中，可能所有低于某一阈值的剂量都是安全的，而当剂量超过该阈值后，毒性会逐渐增强。又或者，在一项动物种群丰度研究中，种群可能缓慢增长到某一阈值规模，但一旦超过某一规模，就可能因食物有限而迅速减少。

阈值模型是机制转换模型（regime switching models，RSM）的特殊情形。在 RSM 建模中，不同的模型适用于某个（些）关键变量的不同取值区间。

教材第 5.4 节讨论单变量时间序列的阈值自回归模型（threshold autoregressive models，TAR）。在 TAR 模型中，AR 模型分别在以因变量定义的两个或多个取值区间内估计。这些 AR 模型的阶数可以相同，也可以不同。为方便起见，通常假定它们具有相同的阶数。

教材只考虑单一阈值，因此会有两个独立的 AR 模型——一个用于超过阈值的值，一个用于不超过阈值的值。困难在于确定是否需要 TAR 模型、使用什么阈值，以及 AR 模型的阶数。对于可能适用 TAR 模型的数据，一个特征是：当数值高于某一水平时，其上升和/或下降的速率可能与数值低于该水平时不同。

阈值水平的估计多少带有主观性。许多分析人员会尝试多个不同的阈值水平，以争取对数据给出良好拟合（用 MSE 值和残差的一般特征来衡量）。AR 模型的阶数也可能需要反复试错，尤其是当数据的内在模型可能不是 AR 模型时。分析人员通常从他们认为可能高于必要阶数的阶数开始，然后根据需要降低阶数。

教材第 5.4 节涵盖了阈值模型，并包含一个很好的例子。在本课中，我们讨论该例子并给出 R 代码。该例的序列是美国 11 年间由流感导致的月度死亡率（n = 132）。由于流感的流行性质，当死亡率高于某一阈值时序列的行为与低于该值时相当不同。

第一步（永远如此）是绘制数据图。下面是该数据的时间序列图。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-flu-series.png" alt="图 13.5：流感流行数据的时间序列图" caption="图 13.5：流感流行数据的时间序列图" >}}

> **注意！**
>
> 急剧上升（以及下降）的时期。作者还注意到轻微的下降趋势，因此考察了一阶差分。下面是一阶差分的时间序列图。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-flu-first-difference.png" alt="图 13.6：流感疫情数据一阶差分的时间序列图" caption="图 13.6：流感疫情数据一阶差分的时间序列图" >}}

与原数据一致，我们看到某些时期出现急剧的上升和下降。经过一些尝试之后，作者决定对两个区间分别使用 AR(4) 模型：一阶差分大于或等于 .05 之后的数据，以及一阶差分小于 .05 之后的数据。模型拟合良好，如下列图所示——残差的 ACF 与 PACF，以及一张比较实际一阶差分与预测一阶差分的图。在比较实际值与预测值的图中，预测值沿红色虚线给出。

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-flu-two-regime-ar4-residual-acf-pacf.png" alt="图 13.7：流感数据两个区间分别拟合 AR(4) 模型的残差 ACF 与 PACF" caption="图 13.7：流感数据两个区间分别拟合 AR(4) 模型的残差 ACF 与 PACF" >}}

{{< reader-figure src="courseforge/time-series-analysis/tsa-l13-flu-actual-vs-predicted.png" alt="图 13.8：流感数据实际一阶差分与预测一阶差分的对比图" caption="图 13.8：流感数据实际一阶差分与预测一阶差分的对比图" >}}

### R 代码 {.unnumbered}

该示例的 R 代码如下。在 `ts.intersect` 命令内，`lag(,)` 命令生成滞后项，输出的矩阵不会包含有缺失值的行。代码中，我们对全部数据做 AR(4) 模型的回归拟合，以便设置将用于两个区间分别回归的变量。

> **注意！**
>
> 阈值在命令 `c = .05` 中定义。代码会执行两个回归，确定残差及其 acf/pacf，并生成实际值与预测值的图。

```r
library(astsa)
flu = scan("flu.dat")
flu = ts(flu)
plot(flu,type="b")
y = diff(flu,1)
plot(y,type="b")

model = ts.intersect(y, lag1y=lag(y,-1), lag2y=lag(y, -2), lag3y=lag(y,-3), lag4y=lag(y, -4))
x = model[,1]
P = model[,2:5]
c = .05 ## Threshold value

##Regression for values below the threshold
less = (P[,1]<c)
x1 = x[less]
P1 = P[less,]
out1 = lm(x1~P1[,1]+P1[,2]+P1[,3]+P1[,4])
summary(out1)

##Regression for values above the threshold
greater = (P[,1]>=c)
x2 = x[greater]
P2 = P[greater,]
out2 = lm(x2~P2[,1]+P2[,2]+P2[,3]+P2[,4])
summary(out2)

##Residuals
res1 = residuals(out1)
res2 = residuals(out2)
less[less==1]= res1
greater[greater==1] = res2
resid = less + greater
acf2(resid)

##Predicted values
less = (P[,1]<c)
greater = (P[,1]>=c)
fit1 = predict(out1)
fit2 = predict(out2)
less[less==1]= fit1
greater[greater==1] = fit2
fit = less + greater
plot(y, type="o")
lines(fit, col = "red", lty="dashed")
```

R 中的 `tsDyn` 包已将这段代码简化为寥寥几个步骤：

```r
install.packages("tsDyn") #if not yet installed
library(tsDyn)
flu.tar4.05=setar(dflu, m=4, thDelay=0, th=.05) #dflu=diff(flu,1) as given in the text
summary(flu.tar4.05) #this shows the final model above and below .05
plot(flu.tar4.05) #cycles through fit and diagnostic plots 
```

如果不向 th 选项提供阈值，setar 会在网格上搜索以选择阈值（.036）：

```r
flu.tar4=setar(dflu, m=4, thDelay=0)
summary(flu.tar4)
plot(flu.tar4)
```
