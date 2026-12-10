---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_1808a3a3e62611f184bd52540072b1e8
    ReservedCode1: xl2uuRengsJmqfxIRgUENt/0JGZW9b6bSdA+a6YYdXGC35bsHrTPo2gI54G4xPXd8T62rf40Y5G/Oq4jNuFjc0SCbo0JaSfFh8Ap+SD2+te7a165yHMJ0C7DslesvdbRvit8/G5OykzYoCnyt6XbsxIajb6S75OgiaLvh05STCDtETv2u3VANvkt35E=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_1808a3a3e62611f184bd52540072b1e8
    ReservedCode2: xl2uuRengsJmqfxIRgUENt/0JGZW9b6bSdA+a6YYdXGC35bsHrTPo2gI54G4xPXd8T62rf40Y5G/Oq4jNuFjc0SCbo0JaSfFh8Ap+SD2+te7a165yHMJ0C7DslesvdbRvit8/G5OykzYoCnyt6XbsxIajb6S75OgiaLvh05STCDtETv2u3VANvkt35E=
---

# KJ-20261120-139_自足包 | 生物 | 共祖系数速查

## 一、一句话定义
共祖系数 f（Malécot）＝从两个个体各随机取一个等位基因，二者为同一祖先等位基因拷贝的概率。

## 二、三个 f/r 不要混
| 量 | 抽样单位 | 数学形式 | 出处 |
| --- | --- | --- | --- |
| 近交系数 f | 一个体的两个等位基因 | 概率 | Wright 1921 |
| 关系系数 r | 两个体 | 期望比例／相关 | Wright 1922 |
| 共祖系数 f | 两个体各一个等位基因 | 概率 | Malécot |

换算：同一近交基准下 r = 2f。记号冲突（f 两用）是历史遗留，读文献须看主体是谁。

## 三、怎么算
1. 有系谱：按亲本贡献逐代回溯到共同祖先（贡献法）。
2. 无系谱：用遗传标记估计。
3. 谱系完备的驯化作物是经典算例场景。

## 四、有限群体的必然结论
规模固定的有限群体中，经若干代后所有个体皆有共同祖先，故 f → 1。标准设定：无性群体、规模 N、每代每体产 k ≫ 1 后代、从中随机抽 N 个成新代。
含义：f → 1 是遗传多样性流失的形式化，不是道德判断。

## 五、错用清单
| 错法 | 纠正 |
| --- | --- |
| 共祖系数 = 关系系数 | 二者差 2 倍且形式不同（概率 vs 相关） |
| 共祖系数可以 > 1 | 它是概率，值域 [0,1] |
| 近交系数高即「必然出现遗传病」 | f 只给同源同一概率，不含表型后果 |
