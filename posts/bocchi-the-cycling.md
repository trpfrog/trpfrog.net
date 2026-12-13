---
title: レンタサイクルを乗り継いで節約するのはやめた方が良い
subtitle: 散歩・徒歩・苦行 Advent Calendar 2023
date: 2023-12-25
held: 2023-12-10
tags:
  - 自転車
  - 長編記事
minimap: enabled
description: TVアニメ「ぼっち・ざ・ろっく！」最終回から一周年なので下北沢から金沢八景までレンタサイクルで行ってきた／ユーフォクリアファイルを求めてイオンもハシゴするよ
thumbnail: https://media.trpfrog.net/blog/74f0980e742eefde.jpg

---

<!-- begin head -->

<style>
.rental-block {
  display: flex;
  gap: 3px; 
  flex-direction: column;
  align-items: center;
  line-height: 1.5;
  margin: 5em 0
}
.rental-block-top-text {
  font-size: 1em;
  font-weight: bold;
  text-align: center
}
.rental-block-title {
  font-size: 2em;
  width: fit-content;
  font-weight: bold;
  border-width: 2px 0 2px 0;
  border-color: var(--body-background, lightgray);
  border-style: solid;
  line-height: 1.6
}
.rental-block-bottom-text {
  text-align: center;
}

.bicycle-itemize ul {
  & > li:before {
    position: absolute;
    top: -3px;
    left: -1.2em;
    content: '🚲';
    background: none;
  }
}
</style>

```post-module
function toMinutesOfDay(hhmm: string) {
  const [hours, minutes] = hhmm.split(':').map(e => parseInt(e, 10))
  return hours * 60 + minutes
}

function formatTime(minutesOfDay: number) {
  const hours = Math.floor(minutesOfDay / 60) % 24
  const minutes = minutesOfDay % 60
  return `${hours}:${minutes < 10 ? '0' + minutes : minutes}`
}

type RentalProps = { station: string; start: string; times?: number }

export function startRental(props: RentalProps) {
  const finish = formatTime(toMinutesOfDay(props.start) + 30)

  return `
<div class="rental-block">
<div class="rental-block-top-text">
${props.times ? `🚲 ${props.times} Ride 🚲<br>` : ''}${props.station}
</div>
<div class="rental-block-title">
${props.start} レンタル開始
</div>
<div style="text-align: center">
返却期限 ${finish}
</div>
</div>
`
}

export function finishRental(props: RentalProps & { finish: string; 'total-price': number }) {
  const minutes = toMinutesOfDay(props.finish) - toMinutesOfDay(props.start)
  const price = minutes > 30 ? 230 : 130

  return `
<div class="rental-block">
<div class="rental-block-top-text">
${props.times ? `🚲 ${props.times} Ride 🚲<br>` : ''}${props.station}
</div>
<div class="rental-block-title">
${props.finish} 返却完了
</div>
<div class="rental-block-bottom-text">
利用時間 <b style="${minutes > 30 ? 'color: red' : ''}">${minutes}</b> 分<br>料金 <b style="${minutes > 30 ? 'color: red' : ''}">${price}</b> 円 (累積 <b>${props['total-price']}</b> 円)
</div>
</div>
`
}

export function timeLimit(props: { start: string; current: string }) {
  const minutesLeft = 30 - (toMinutesOfDay(props.current) - toMinutesOfDay(props.start))

  if (minutesLeft >= 0) {
    return `<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">${minutesLeft || 1}</span> 分${minutesLeft === 0 ? '未満' : ''}</div>`
  } else {
    return `
<div class="time-limit" data-time-limit="expired">
返却予定時刻から <span style="color: red"><span class="time-limit-counter">${-minutesLeft}</span> 分経過</span>
</div>`
  }
}
```

<style>

.time-limit {
  border-bottom: #c9abab 5px solid;
  font-size: 1.2em;
  font-weight: bold;
  line-height: 1;
  vertical-align: baseline;
  width: fit-content;
  padding-right: 3px;
  margin: 1.5em 0;
}
.time-limit:before {
  content: '\23F3'; /* ⏳ */
  margin-right: 4px;
  font-size: 1.2em;
}
.time-limit[data-time-limit="expired"]:before {
  content: '\231B'; /* ⌛️ */
}
.time-limit-counter {
  font-size: 1.5em;
  letter-spacing: -1px;
}

</style>

<!-- end head -->

```centering
**この記事は<span class="tw-inline-block">「[散歩・徒歩・苦行 Advent Calendar 2023](https://adventar.org/calendars/8696)」</span>
<span class="tw-inline-block"><span style="font-size: 1.5em">25</span> 日目の記事です。</span>**
```

```link-embed
https://adventar.org/calendars/8696
```

24日目の記事は**電気通信大学体育会ヨット部**さんの『**電通大ヨット部1年目が徒歩部に参戦してみる件**』でした。**ヨット部！？**

```link-embed
https://salty-angelfish-229.notion.site/1-1741eafe621148b5a14753e7c61162e9
```

変な個人の生やした謎のアドベントカレンダーに部活動の人が記事寄稿してくださることあるんだ……ありがとうございます。

> ほかの部活とも関わってみたいのでたぶん参加登録したのですが

絶対変なオタクしか読んでないと思います……。

> **冬でも体験会やってるので来てください^^/**

```use-effect
const div = document.getElementById('edit-me-impression')
if (!div) return;
let flag = false;
const defaultText = div.innerText;

let timeoutId = null;
const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && !timeoutId) {
    timeoutId = setTimeout(handler, 1000);
  }
});

const handler = async () => {
  if (!flag) {
    flag = true;
    const asyncSleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // テキストが少しずつ削られていく処理
    let text = div.innerText;
    while (text.length > 0) {
      text = text.slice(0, -1);
      div.innerHTML = text || '&nbsp;';
      await asyncSleep(20);
    }
    div.style.fontWeight = 'bold';
    div.style.minHeight = '50px';
    const msg = '読者の皆さんも是非体験に行かれてはいかがでしょうか？';
    for (let i = 0; i < msg.length; i++) {
      div.innerText = msg.slice(0, i + 1);
      await asyncSleep(50);
    }
  }
};

observer.observe(div);

return () => {
  observer.disconnect();
  if (timeoutId) clearTimeout(timeoutId);
  div.innerText = defaultText;
};
```

<div id="edit-me-impression" style="opacity: 0.5; font-style: italic; font-weight: bold; width: 100%; min-height: 50px">
お前を苦行へと誘う……
</div>

<!-- window break -->


こんにちは、つまみ ([@TrpFrog](https://twitter.com/trpfrog)) です。
<b>「散歩・徒歩・苦行 Advent Calendar 2023」</b>も最終日、**25日目**でございます。
~~4記事くらいメロンパンですが、~~ **まさか25日分も埋まるとは**夢にも思っていませんでした。
記事を寄稿してくださった皆さん本当にありがとうございます。
いろいろな徒歩・苦行を見られて大変満足しております。

その昔、**小学生の頃**、アドベントカレンダーというものに興味を持ちまして、友人各位に「アドベントカレンダーやりませんか！？！？」と言ったものの、**全員から「は？」という顔をされて企画が頓挫した**こともありました。やっとできて良かったです。

改めて参加してくださった皆さん、ありがとうございました。

---

さて、最終日の苦行を始めていきましょう。
自分でカレンダーを立てておいてアレなのですが、今回は**逆張って**、徒歩ではなく**自転車**を使ったあることに挑戦してみようと思います。
**最近微妙に膝が痛い**ですからね、皆さんも気をつけてください。

皆さんは**レンタサイクル**をご存知でしょうか？お金を払うと電動自転車 (とは限りませんが) を貸してくれるサービスがあります。

![](/blog/7b8ebc2d258d97cc.jpg?w=1238&h=626&th=HAgKDIJ2eImAiIdid4aWkGkJuQ "電通大前のレンタサイクル (ストリートビューより)")

レンタサイクルをやっている会社もいろいろあるのですが、今回その中でもメジャーであると思われる **HELLO CYCLING** を使って長距離を走ってみようと思います。

## ルール

### 目的地

今回走る区間ですが、**下北沢から金沢八景 (神奈川県)** とします。

![](/blog/e54dec585417b81b.jpg?w=1419&h=1846&th=uOcFHQZveU2IZ3h3eWWIdz9M99NT "Googleマップ情報だと42kmだが……？")

なぜこの区間か？と言いますと、記事の投稿日の今日、2023年12月25日が **TVアニメ「ぼっち・ざ・ろっく！」最終回の放送からちょうど1年**だからです。**？**

ぼっち・ざ・ろっく！未履修の方に説明しますと、作品の舞台が下北沢で、主人公のぼっち、後藤ひとりの家が金沢八景 (神奈川県) なので、この区間を自転車で走ろう！ということです。**なぜ？**

ちなみにこのルートの端点以外に聖地は存在しません。なので**ほとんど聖地巡礼と全く関係ない記事**となっております。

それと原作5巻には……

```conversation
伊地知虹夏: あとはひたすら練習あるのみ！
伊地知虹夏: ……で、熱中し過ぎてぼっちちゃんだけ終電逃しちゃったと……
後藤ひとり: あっはい
後藤ひとり: あっじゃあまた月曜日、**レンタサイクルで帰ります**
ゲーミング虹夏: **徒歩じゃないの！？** 👹
```

……というぼっちが終電を逃してそのままレンタサイクルで帰るエピソードがあるので、ファンとして真似してみたかったのもあります。**(そんなエピソードはない)**


### レンタサイクル

ただレンタサイクルで走るだけでは「電動のママチャリで走ってきたよ〜笑」という記事になってしまいます。**苦行要素が皆無**です。そこで **HELLO CYCLING のシステム**に注目したルールを設けたいと思います。

> |都道府県|市区町村                     |利用開始30分まで|延長15分ごと|12時間まで|
> |--------|-----------------------------|----------------|------------|----------|
> |東京都  |<small>※板橋区を除く</small>|130円〜         |100円〜     |1800円〜  |
> |神奈川県|<small>※箱根町を除く</small>|130円〜         |100円〜     |1800円〜  |
> 
> <small> 利用料金表 (https://www.hellocycling.jp/notice/index.html) より一部抜粋 </small>

この表を見てください。東京都や神奈川県では基本、**最初の30分は130円、それ以降は100円/15分**という設定になっています。これはつまり、**最初の30分で乗り捨てて、次々と新しい自転車に乗った方が安い**ということです。

![](/blog/3d659024afd574bf.png?w=2212&h=890&th=OwgCC4L2uHiOc9aoSHCLWAc "乗り換えると安くなるイメージ")

HELLO CYCLING では**対応している駐輪場 (ステーション) で乗り捨てができる**ためこのようなことが可能になっています。ということで、少しでも交通費を抑えるため次のルールを設けます。

````titled-frame
ルール (1)

```centering
***借りた自転車は30分以内に返却する***
```

間に合わなかった場合も「でもどうせ延長したんだからもうちょっと走ろうよ〜」とか言わず、急いで最寄りのステーションに返却する。
````

微妙に「少しでも交通費を抑えるため」に反している気がしますが、気にしないことにします。

それともうひとつ、このままでは**同じステーションで自転車を交換する**ことが最適解になってしまいます。<b>「1時間無料の駐輪場で1時間おきに自転車抜き差しすればずっと無料で駐輪できる」</b>みたいなセコさがあるので、このルールを付け加えたいと思います。

````titled-frame
ルール (2)

```centering
***同じステーションは2度以上利用しない***
```

![](/blog/3ef1a2510e56f880.png?w=2190&h=898)

利用開始・返却をそれぞれ1回の利用とみなして、2度以上の利用をしない。
ステーション間の移動は徒歩で行う。
````

いい感じに徒歩タイムも設けられて楽しそうです。
ちなみにステーションはかなり密集して存在しているので、長距離徒歩が発生することはなさそうです。

以上、2つのルールでレンタサイクルに乗り、**下北沢から金沢八景まで**行ってみたいと思います。

それでは始めていきましょう！

<!-- window break -->

## 2023年12月10日 11:00 🚃 下北沢駅

![](/blog/dc37e8f6b4d1961b.jpg?w=3502&h=2627&th=YQgGDYI7lcDdp3gsU3a5ampc8LxC&lat=35.66159&lng=139.66655&dir=44 "下北沢駅のぼざろ広告")

午前11時 **下北沢駅**でございます。なぜスタートがこんな遅い時間になってしまったのかと言いますと、**今日の私にはレンタサイクルがあるから**です。

![](/blog/1ff947042bdcaaa3.jpg?w=1179&h=2327&th=eOcFFASJlon4ZIaYmHeMnP_F9w)

Google マップも**3時間**で着くと言っています。いや〜〜〜〜〜流石に目標設定間違えましたね！このままいけば「苦行」でなくなるので困っちゃいますね！<b>「徒歩も苦行もやめるとこんなに楽しいです！いかがでしたか？」</b>と煽る形でカレンダーを締めくくることになります。それもアリ！笑

徒歩ですら「10時間」で着くのですから自転車が10時間以内につけないわけがないです。余裕も余裕です。

![](/blog/21b2ca41639ccae2.jpg?w=4032&h=3024&th=YecNDYKJhnh_h3d3iGeHeXZQeAh2&lat=35.66167&lng=139.66763&dir=235)

そういうわけで改札を出て最初の目的地を目指します。

## 11:10 🚶 ダイエー下北沢店

![](/blog/2102ec49c009455a.jpg?w=4032&h=3024&th=HNcNJYSsRod_eIdlhmh5dzyguAOZ&lat=35.66118&lng=139.66737&dir=237)

すみません、初っ端から脱線をしております。**ダイエー下北沢店**です。

実は、今回のサイクリングにはもうひとつの目的があります。それは <b>"赤城乳業「Sof'」シリーズ× 『響け！ユーフォニアム～アンサンブルコンテスト～』コラボ" クリアファイル</b>の回収です。(オタク)

```link-embed
https://anime-eupho.com/news/?id=512
```

サイトを見ていただければわかる通り、**激ヤバ絵柄**です。**ええ！？！？！？！？なんで同じ味のアイス食べさせてるの！？！？！？！？何！？！？！？**

たった150円程度のアイスを2つ買うだけで、描き下ろし激ヤバ絵柄クリアファイルがもらえる怖いキャンペーンです。**これもうクリアファイルにアイスが付いてきてるようなものだろ**

```horizontal-images
![](/blog/664eae206b42397d.jpg?w=1024&h=768&th=khgKDYCQmmiyVoaDiriVd7929e4h&lat=35.60063&lng=139.50878&dir=206&route=exclude)
![](/blog/255b3b45a735b912.jpg?w=1024&h=768&th=TQgKDYAgindol3iRaqiGl0eCcIAW&lat=35.59631&lng=139.50811&dir=127&route=exclude)
新百合ヶ丘のイオンから西麻布のイオンまではしご徒歩している様子 (12月8日)
```

キャンペーンが始まったのが**12月6日**、私がこのキャンペーンのことを知ったのは**12月8日**のことでした。
当然血眼になって、キャンペーンを実施している近隣 **7** 店舗 (イオン・ダイエー) を巡りました。
しかし、強火オタクの手により**在庫はとっくに枯れており**途方に暮れるしかなかったのです。
漏れは敗北したのです。

![](/blog/61f6b32d5e177e2c.jpg?w=1179&h=1694&th=GQgGDQI3InKpGZlomGTHB3agFAYq)

しかし、翌日届いたオタクからのDMにより事態は一転します。なんと、**まだ在庫のある店舗がある**というのです。
銚子には行けなくても、これから自転車で向かう先々のイオンには在庫があるかもしれないのです。ワクワクしませんか？ということで**宝探し**的に、イオン巡りもしていこうと思います。

ちなみにダイエー下北沢店には当然なかったです。**次！**

---

話が長引いてしまいました。そんなわけで今日は**金沢八景に行きつつ、ダイエー・イオンも巡る**という流れで進めていきたいと思います。

![](/blog/deb9bb2eaedfc8ce.jpg?w=4032&h=3024&th=2vcJDYJEnYeWlmdfddd1plfgl4Vf&lat=35.65980&lng=139.66734&dir=197 "うどんうどんうどん")

ということで最初の<ruby>駐輪場<rp>(</rp><rt>ステーション</rt><rp>)</rp></ruby>、**SANパーク下北沢4** を目指します。

![](/blog/7010974db02836c9.jpg?w=3184&h=2388&th=oPcFHYQ1c5dPZ3adiGZph33AwAgb&lat=35.65889&lng=139.66731&dir=270 "小さすぎる古着屋")

![](/blog/39c82543d67178c0.jpg?w=4032&h=3024&th=3vcJHYLHSYWcfGa_iEh4QsqQqA15&lat=35.65874&lng=139.66749&dir=292 "六差路")

## 11:26 🚶 SANパーク下北沢4

![](/blog/4d249e6428b4c98b.jpg?w=4032&h=3024&th=3vcJFYJohXhrmHlvaGh3h3-H9oho&lat=35.65863&lng=139.66786&dir=191)

のろのろ歩いていると着きました、最初のステーション SANパーク下北沢4 です。ここで事前に予約していた自転車を借ります。

![](/blog/383b7db7d161e818.jpg?w=1179&h=1092&th=OggCD4CyRFml9WicpGhpfpsX97RmT3sI)

その場でも借りられるのですが、今日はこの画像の通り**大人気アトラクション**なので、利用可能な自転車が現れたらすぐ予約！という勢いでいかないと死にます。しかも、下北沢周辺のステーションが枯れると、次に近いステーションが**2km先の三軒茶屋**となりだいぶ苦しいです。せっかく自転車の使える今回、徒歩をすることは最も愚かな行為であると言われています。


```twitter-archived
id: 1733676254833025475
date: 2023-12-10
tweet: 今回は課金アイテムを使います、ふっふっふ
```

![](/blog/13039bf5f5e1a52d.jpg?w=4032&h=3024&th=HfgFDYK4eJhdl4dzdAh3hXaPhfeY&lat=35.65850&lng=139.66792&dir=184)

なんとか予約できたこの自転車に乗り込みます。自転車の近くから、HELLO CYCLING アプリの「**解錠**」ボタンを押すとレンタル開始です。


![](/blog/f8fa09847cb14d64.jpg?w=1179&h=493&th=NhkGK4K-sGbHWJqFUD4E9EM "解錠ボタン")

それでは自転車に乗って次の目的地、**三軒茶屋**に向かいましょう！

```use-component
component: startRental
station: SANパーク下北沢4
start: 11:29
```


ということで始まり……**ｸﾞﾆｭ**

**おや？**

![](/blog/7ee350cca67b040b.jpg?w=1024&h=768&th=3fcFBYC7qZhvmXhYiJZoTc-G-RxZ&lat=35.65862&lng=139.66789&dir=203)

```centering-with-size-bold
2em
初手パンク自転車
```

```use-component
component: finishRental
station: SANパーク下北沢4
start: 11:29
finish: 11:31
total-price: 0
```


**幸先が悪すぎる**

幸い、HELLO CYCLING では**同一ステーションに3分以内に返却する**場合に限り、レンタル料が0円になります。
こういうトラブルを踏んだ場合は慌てず落ち着いて、素早く返却しましょう。

```link-embed
https://www.hellocycling.jp/faq/
```

> 安全のため、該当車両の利用は中止いただき、 別の車両をご利用ください。利用開始から3分以内に同一ステーションに返却いただければ料金はかかりません。<br>
> また、よろしければアプリ内「ヘルプ」ページの「自転車の不具合」フォームより状況をお知らせいただけますと幸いです。

不具合連絡する場所見当たらないから放置してたんですけど、一応伝えるフォームあったんですね……送ればよかったぜ、**すまん！**
自転車のバッテリー交換ついでに点検してくれるものだと思ってました。

![](/blog/1c06c2dec0b824b9.jpg?w=1069&h=1531&th=OggCBQL6S02neXjEd4N5yQaXh2Bp)

先にも述べたように**この近くに借りられる自転車がない**ので、最初は歩いて三軒茶屋に向かいます。いつまでも自転車移動するシーンが出てこねえ！



```twitter-archived
id: 1733676431052615863
date: 2023-12-10
tweet: おい！パンクしてんじゃねえか！<b>徒歩開始❗️</b>
```

```twitter-archived
id: 1733693135958753300
name: デギ
userid: degui_3bitto
date: 2023-12-10
tweet: <b>どこまでも徒歩に恵まれてて笑顔</b>
```

![](/blog/77efc4805e2e887a.jpg?w=4032&h=3024&th=XAgKDYIj-wh5hniCa3WHd7uvp8-J&lat=35.65852&lng=139.66792&dir=174 "駐輪場にあった良い張り紙")

## 11:35 🚶 三軒茶屋へ向かう

仕方ないので歩いて三軒茶屋に向かいます。**くやし〜〜〜〜**

![](/blog/70297f8f848c1431.jpg?w=2048&h=1536&th=mucJFYIFeWibdYePeKZmp5SAVQpH&lat=35.65734&lng=139.66772&dir=205)

進みます。

![](/blog/596c7f3a3224ef4b.jpg?w=2767&h=2075&th=GvgNDYJ5eJhkeIh_aYiJdmZTX2n0&lat=35.65700&lng=139.66767&dir=237 "おしゃれシャッター")

![](/blog/38011c7af89adb85.jpg?w=4032&h=3024&th=n-cFJYRvkKjOeHhdp6dldJRDQCoE&lat=35.65464&lng=139.66723&dir=113 "川沿いの緑道")

世田谷近辺では川？沿いの緑道をよく見かける気がします。
良い散歩道のある地域の人はちょっと羨ましいですね。僕もそういうところ住みたいぜ

![](/blog/f262a4b64745b9a3.jpg?w=2048&h=1536&th=2fcJDYIDl4m3hoiqdrd2elOgJAg5&lat=35.65226&lng=139.66728&dir=179)

進みます。

ブログに書くネタを集めるためにボイスメモをつけながらぼそぼそ喋っていたのですが、不審者だったかもしれません。ちなみに今まったくボイスメモを参考にせずに記事を書いているので、本当に無意味です。

![](/blog/77958b234a96c990.jpg?w=4032&h=3024&th=G9cJNYa2Z3h7iHefh1iJiGmQlAZY&lat=35.65219&lng=139.66726&dir=182 "なんで撮ったのか全く覚えてないけど、気付きがあったので撮って良かった写真")

ここの通りは「**茶沢通り**」というらしいです。三軒**茶**屋と下北**沢**を結ぶからでしょうか。

![](/blog/3f9ea643965d7657.jpg?w=2048&h=1536&th=G_gJDYCvbZZpV3lmmIaZmIwC5I_z&lat=35.65006&lng=139.66761&dir=12)

LUUP の自転車がありました。これに乗っても良いかな〜とも思ったのですが、

![](/blog/cddf69d7e631cd8f.jpg?w=3007&h=2255&th=GdcFFYRx5iqXaGiZmwSImI_FXp-q&lat=35.65007&lng=139.66761&dir=100)

**基本料金 50 円 + 時間料金 15 円／分** だったのでやめました。<br>
**30分500円！？！？** 今僕は 30 分 130 円乗り継ぎ乞食をやろうと思ってるのに……

```link-embed
https://luup.sc/news/2023-09-29-fee-revision/
```

今調べてみたのですが、11月から価格改定があって**30分200円**になっていました。**それでも高い……**
サブスク入るとマシになるっぽいのでサブスク前提のサービスなのかも

![](/blog/72a1ecba1ae44a84.jpg?w=2048&h=1536&th=3PcJHYIgNqlnhYduh8d3l5iAhglJ&lat=35.64880&lng=139.66828&dir=171)

進みます。

![](/blog/81ac3466fb6de62c.jpg?w=2048&h=1536&th=HfgJDYIJometRXhrh4h2lvdXUX9E&lat=35.64569&lng=139.67021&dir=170 "👁️")

## 12:00 🚶 三軒茶屋駅

![](/blog/75823d898a454484.jpg?w=2048&h=1536&th=m_cJJYSIiXied3dfd9iGYnRAQQcE&lat=35.64368&lng=139.67114&dir=124)

いまいち景色の分かりにくい写真ですが、**三軒茶屋駅**に着きました。

![](/blog/a3aa6e4e17ba38ef.jpg?w=2048&h=1536&th=XOcJHYRzeHhvhne4dpirdH2g1AdK&lat=35.64369&lng=139.67091&dir=125)

右側はこうです。

三軒茶屋、勝手にもうちょっとおしゃれなイメージを抱いていたのですが、意外とごちゃついていますね。
なんでも雑多にあって住みやすいかもしれません。

![](/blog/f156c5a9937b591e.jpg?w=1179&h=1534&th=eAgCDQDdcUrFE1vihh9n_YDgTwbv)

三軒茶屋のレンタサイクルも当然**大人気アトラクション**なので、ほとんど利用中かどこかに持ち出されています。そんな中一箇所だけ自転車があったので急いで予約します。

ところで、この近くには**ダイエー**があります。予約は30分間有効なので、その隙にダイエーに行ってしまいましょう。

<div class="time-limit">予約解除まで残り <span class="time-limit-counter">30</span> 分</div>

![](/blog/0f86dcf7ce1eecf7.jpg?w=2048&h=1536&th=2ucNLYZDmViPdoaHd2Z3aPZzZU9n&lat=35.64315&lng=139.67147&dir=88)

予約の有効期限が切れないうちに急いでダイエーに向かいます。

![](/blog/f7fe29a8c255d209.jpg?w=2048&h=1536&th=HPgJDYIjdomfh4iKeXdnho7P4tgM&lat=35.64247&lng=139.67190&dir=162 "胃袋みたいな道")

![](/blog/e2931e413a563b7d.jpg?w=4032&h=3024&th=3vcFFYRJhYhcZIhvRqh3l3BLCZaF&lat=35.64193&lng=139.67259&dir=126 "サンタさんいる！")

![](/blog/87927d158957fb00.jpg?w=2048&h=1536&th=3ucJJYYWZ4a6Voefd7d3iFCICXWY&lat=35.64196&lng=139.67266&dir=66 "商店街的なものを進む (ボケすぎ)")

## 12:06 🚶 ダイエー 三軒茶屋店

<div class="time-limit">予約解除まで残り <span class="time-limit-counter">25</span> 分</div>

![](/blog/490dc2c7f68d68da.jpg?w=2048&h=1536&th=2PcJJYSaaqefh3h0ZoiHd4AzAVcy&lat=35.64238&lng=139.67295&dir=43)

**ダイエー三軒茶屋店 (イオンフードスタイル)** に来ました。

さて、**クリアファイル**はあるのでしょうか……？

<div style="height: 30vh"></div>

![](/blog/b146f2e53436d302.jpg?w=4032&h=3024&th=2wcKHYSfJ7V8t5uWRXeFd4AjAEcR&lat=35.64238&lng=139.67295&dir=43)

**ですよね〜〜〜〜**、次行きます。

<div class="time-limit">予約解除まで残り <span class="time-limit-counter">21</span> 分</div>

![](/blog/10b76f379a8ebbf9.jpg?w=2048&h=1536&th=HPgJFYJfuVaeZXl2l4eXhvNQEB81&lat=35.64293&lng=139.67306&dir=186)

戻ります。時間はまあ、余裕そうです。

<div class="time-limit">予約解除まで残り <span class="time-limit-counter">19</span> 分</div>

![](/blog/ba6f9de120353b02.jpg?w=2048&h=1536&th=FQgKDYJ2eYigiomXd6d3tMaQewra&lat=35.64346&lng=139.67125&dir=286)

駅前まで戻ってきました。

次のステーションのさいとうビルは確かこのあたりなので、地図を見ながらゆっくり探そうと思います。

## 1st Ride: さいとうビル (三軒茶屋付近)

![](/blog/6d9abd414cb6f02b.jpg?w=2048&h=1536&th=GwgGFYI4eZKAl0dtd3h4t3l_t_WH&lat=35.64404&lng=139.67098&dir=39)

時間内にステーションに戻ってこれました。あっさり、という感じです。

そんなわけで今度こそ、**パンクしていないことも確認**し、自転車で移動しようと思います。

```use-component
component: startRental
times: 1st
station: さいとうビル (三軒茶屋付近)
start: 12:13
```

```use-component
component: timeLimit
start: 12:13
current: 12:13
```

```next-page
Ride on...
```

<!-- page break -->

ここでもう一度今回のルールを確認しておきます。

```titled-frame
ルール

<div class="bicycle-itemize">

- レンタサイクルは**各回 30 分以内に返却**し、間に合わなかった場合もできるだけ早く最寄りのステーションに返却する (30分以降は 15分ごとに 100 円かかる！)
- **同じステーションは2度使用しない** (貸し借りを同じステーションで行わない)

</div>

```

ということで走っていきましょう。

<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">23</span> 分</div>

![](/blog/ddb5d03f7785791b.jpg?w=2048&h=1536&th=WvgFDYIvp1jmuGmqhHZVWmaP1PMC&lat=35.63856&lng=139.66741&dir=220)

さて、デカい道を進んでいきます。自転車通行可ではなさそうな感じがしたのでこのあと仕方なく車道に降りたのですが、**路駐多すぎ**、**車ビュンビュン走りすぎ** で最悪でした。

<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">19</span> 分</div>

![](/blog/0e241f57fa35769c.jpg?w=2048&h=1536&th=m-cJFYJIhId_dnhpdnd4dpl1kEoG&lat=35.63352&lng=139.66416&dir=175)

最悪なので住宅街に逃げます。あんな道走ってられませんからね。

ところで電動自転車に乗るのは2回目 <small>(1回目は一昨日、クリアファイルを探しに調布→稲城長沼に行った)</small> なのですがあまり速度出ませんね。リミッターがかかっているのか？と思うくらい速度に上限があるように感じます。まあ、勝手に安全運転になってくれるので良いのですが……。

と思って調べたのですが本当にリミッターついてるんですね、電動の補助機能のリミットが法律で定められているらしい。

でも速度が固定されているメリットもあって、たぶんこの先到着予定時刻の見積もりが簡単になるはずです。

![](/blog/b31e73e4680c64fd.jpg?w=2048&h=1536&th=HfgJFYINbIetlWiLd4h3eKqN8MYa&lat=35.63322&lng=139.66423&dir=234)

進みます。意外と時の進みが早くて驚きます。

ところで自転車ブログ書くのめちゃ大変じゃないですか？**ちょっと走って、止まって、写真撮って、ちょっと走って、止まって、写真撮って、ちょっと走って、止まって、写真撮って……** を繰り返すの苦痛すぎる、もう眼球がカメラになってくれんかな

## 12:31 🚲 駒沢オリンピック公園

<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">11</span> 分</div>

![](/blog/d942c1bf54fe695e.jpg?w=2048&h=1536&th=F_gJFYLAulx3jKZMiCmKeCrQ-BZ8&lat=35.62699&lng=139.66451&dir=228)

**駒沢オリンピック公園** にやってきました。そろそろ時間もヤバいのでステーションを見つけたいところです。確かこの公園には 3 つくらいステーションがあるはずです。

![](/blog/ab344b51f9644cb4.jpg?w=2048&h=1536&th=WQgKFYI0mmlzlndgd4h5fJpNkMcF&lat=35.62680&lng=139.66386&dir=320)

公園の中に入ってみると**サイクリングコース**が出現しました。楽しそうです。走ってみましょう！

途中、駐輪場みたいな場所をいくつか見つけたのですが、どれもレンタサイクルのステーションではないらしく困りました。

<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">7</span> 分</div>

![](/blog/fc296f969911046e.jpg?w=2048&h=1536&th=mggKFYJKQ3ZvaHeah4iJd2EkAAQQ&lat=35.62366&lng=139.66099&dir=80 "自転車専用の橋")

そろそろ時間がなくなってきました。流石にこの橋の先には駐輪場があるだろうと思われるので**急ぎます**。
なんたってサイクリングコースですからね、多少速度を出しても文句は言われないでしょう。**しまった！この自転車速度出ないんだった！**

<div class="time-limit">返却予定時刻まで残り <span class="time-limit-counter">5</span> 分</div>

![](/blog/100786ec842d64e5.jpg?w=1179&h=814&th=OPgFDYL4Z2llqGd9hah4aTeKYJ-V)

「橋は渡ったぞ、ステーションはどこだ！？」と地図を見たところ、**通り過ぎている**ことが分かりました。**何ィ！？**

しかもサイクリングコースを走ってきたことが仇となり、<b>「逆走禁止」</b>のサイクリングコースのルールにより簡単には戻れません。なんてこった！

どうしようか悩んでいると**園外へと通ずる道**が目に飛び込んできました。**これなら行ける！！！！！**

![](/blog/e72c979b42575368.png?w=2502&h=2332&th=9tcBB4RvqL4hppQldzldonmaGAsnX0MH)

もう普通に急いでたのでこれ以降写真は撮っていません。

## 13:41 🚲 駒沢オリンピック公園きりんさんパーキング

![](/blog/51c427ff1d304bb8.jpg?w=2048&h=1536&th=mAgGHYa-cnRHhqVUZwl4kUa_S_Xa&lat=35.62286&lng=139.66136&dir=343)

```use-component
component: finishRental
times: 1st
station: 駒沢オリンピック公園きりんさんパーキング
start: 12:13
finish: 12:41
total-price: 130
```

なんとか、無事30分以内の返却に成功しました！**危なかった〜〜〜**、大変でした。
次はもう少し時間に余裕を持った返却場所を選びたいですね。

![](/blog/df6f031630a4f609.jpg?w=1179&h=2556&th=EwgOCwQ3dQjIe35mV4WAdAg)

ここは一応国立公園なので、オタクのよくやっているスタンプラリーも埋めておきます。

![](/blog/018dce8bd162c5e9.jpg?w=2048&h=1536&th=nsYJTYpkdoiYiXhwiEhnnHeAeQio&lat=35.62332&lng=139.66233&dir=12)

ここは広い公園で気持ちが良いです。

さて、次のステーションは先ほどと同じく駒沢オリンピック公園の園内にあるステーションです。園内を散歩しながら向かって行きましょう。

![](/blog/bf4f04136ed32087.jpg?w=3960&h=2970&th=XsYJTYqEh4iuiYiDiAd3ioiAhwiI&lat=35.62391&lng=139.66310&dir=309)

さすがオリンピック公園といった感じで、**運動をしている人がめちゃくちゃ多い**です。
複数人で球技をしている高校生・大学生くらいの集団はワラワラいますし、少人数でもなんらかの練習、なんらかのトレーニングをしている人々が目立ちます。年齢問わず運動していて、高齢の方が**柵に捕まって腕立てをしていたり**なんかもしました。

![](/blog/7b2436f7c78d323f.jpg?w=1024&h=768&th=YMYFRYibiIesiYhgdyd3ioeAeAeY&lat=35.62464&lng=139.66291&dir=286)

全員が運動している怖い環境でした。誰か一人くらいレジャーシート広げてお弁当食べてても良いだろ (探せばいたかもしれないが)

![](/blog/333b871430afb9f6.jpg?w=1024&h=768&th=XOcJLYZZi5ifWHdxinhmhXmQoggo&lat=35.62454&lng=139.66294&dir=30 "駐車場みたいな歩行者用スロープ")


## 2nd Ride: 駒沢オリンピック公園サービスセンター駐輪場

![](/blog/b9598c673d19b6eb.jpg?w=1024&h=768&th=XQgKDYCJl5l_iHh5h5dol_mfeq96&lat=35.62460&lng=139.66331&dir=218 "職員専用駐輪場")

スロープを降りると職員専用駐輪場に紛れてレンタサイクル置き場がありました。

![](/blog/42972fa64d4aa05e.jpg?w=1024&h=768&th=HQgKBYCph2l_Znd7dniHd3uvnsj-&lat=35.62456&lng=139.66326&dir=232 "かっこいい自転車")

ママチャリではない**かっこいい自転車**がありました。これに乗ってみたいですね！

![](/blog/a461efbe5a0be06e.jpg?w=1179&h=1147&th=uwgGF4Kq9Jxpl4d4h9d0-njSCEV5UJQG)

> 300円/30分まで <small>(+150円/15分)</small>

**やめます。**

かっこいい自転車は高いので、先ほどと同じく奥のママチャリを使いたいと思います。**レンタル開始！**

```use-component
component: startRental
start: 12:54
station: 駒沢オリンピック公園サービスセンター駐輪場
times: 2nd
```

```use-component
component: timeLimit
start: 12:54
current: 12:54
```

![](/blog/dce1ab91bb54542e.jpg?w=1024&h=768&th=IOcFRYhjd4j_mnj1aYh3MYiAlgho&lat=35.62410&lng=139.66293&dir=269)

2回目のライドが始まりました。

![](/blog/826847599f653ab3.jpg?w=1225&h=1384&th=OAgCBgKinLSKuClzqpeIUJqGf5tqows)

今回は多摩川駅の方を目指そうと思います。
**調布駅の隣の京王多摩川ではなく、田園調布駅の隣の多摩川駅**です。ややこしいですね。

地図アプリでは**自転車でだいたい20分くらい**と書かれているので余裕でしょう！
多摩川駅まで走っていきましょう。

![](/blog/eea0e98db67ae37e.jpg?w=1024&h=768&th=3vcFFYL2uVZzhXWfmIe3V5d_dft3&lat=35.62346&lng=139.66061&dir=187 "IPPUDO")

![](/blog/704addf8ea0b3169.jpg?w=1024&h=768&th=m_cJHYRDeWhshoiPi-h2Z4ZgVQhW&lat=35.62000&lng=139.66079&dir=171)

進みます。

```use-component
component: timeLimit
start: 12:54
current: 13:03
```


![](/blog/395fce8105ec6da9.jpg?w=1024&h=768&th=XecJJYR6d3Z_dnhehniXY5RAMwlE&lat=35.61698&lng=139.66111&dir=179 "公園あり")

![](/blog/c6d858c1b18b2903.jpg?w=2609&h=1957&th=3OcNFYJDh4ppd4hveId4hr2gtwuK&lat=35.61173&lng=139.66351&dir=193 "突然道が細くなる")

```use-component
component: timeLimit
start: 12:54
current: 13:10
```

![](/blog/1fc7a74dd9258ea2.jpg?w=1024&h=768&th=3fcJFYJMb3t-xZZ7d8eaaLto0EoI&lat=35.61005&lng=139.66403&dir=166)

「進みます」くらいしか言うことがありません。
止まりながら写真撮るのは面倒すぎるし、せっかく撮ってもほとんど使い所がないし……しんどくなってきています。

もしかして自転車に乗るのってやめた方が良いですか？

![](/blog/78b0b23b4acb1f45.jpg?w=3361&h=2520&th=G_gFDYL-eIfEfnd9aodoWQV8U0AG&lat=35.60830&lng=139.66361&dir=142 "自転車侵入禁止")

**やっぱり徒歩の方が良いらしいです。**

![](/blog/b589db0c2e22c37e.jpg?w=2000&h=769&th=4fcJE4JNebcmmPiKDEK2MGM&lat=35.60550&lng=139.66264&dir=206 "直進しても左折しても踏切に引っかかる")


```use-component
component: timeLimit
start: 12:54
current: 13:16
```

![](/blog/091a62fe531704ea.jpg?w=1178&h=1416&th=twgCFgCyZ_dpeGaZh3Z2h0iHf1H5FkY)

```centering-with-size-bold
1.5em
全然進んでない！！！！！
```

残り8分だと言うのに、多摩川駅までの道のりの半分くらいしか進んでいません。**まずい！！！！！！！**

立ち止まって写真を撮ったり、地図を頻繁に確認していたりしたせいで完全に予定が狂いました。
このままのペースでは確実に多摩川駅近くのステーションに着くことはできません。

ここでルールをおさらいしましょう。

```titled-frame
ルール

<div class="bicycle-itemize">

- レンタサイクルは**各回 30 分以内に返却**し、間に合わなかった場合もできるだけ早く最寄りのステーションに返却する (30分以降は 15分ごとに 100 円かかる！)
- **同じステーションは2度使用しない** (貸し借りを同じステーションで行わない)

</div>

```

これが意味するのは「時間切れになったときの**最寄りのステーションが孤立**していた場合、**遠く離れた別のステーションまで歩かないといけない**」ということです。なので変な場所で時間切れを迎えるわけにはいきません！！！！！

![](/blog/3ef1a2510e56f880.png?w=2190&h=898&th=PfgFC4Cnt8d4h_d4WINwg_c "(2) 同じステーションは2度使用しない")

<b>「徒歩で長距離移動するのはネアンデルタール人のような判断」</b>とジョー・バイデンが[言っている](https://www.afpbb.com/articles/-/3334768) (フェイクニュース) ように、できるだけ歩く距離は減らしたいです。ですから、**返却するステーションと新しく自転車を借りるステーションは近ければ近いほど嬉しい**です。

![](/blog/ef9ff960fa2a909d.jpg?w=920&h=1071&th=NRkGFgKBiPh7qWeohodViVZXj0DaBYY)

そういうわけで、若干遠回りになってしまいますが**2つのステーションが近接している地点**を目指します。

これ以降も歩行距離を減らすため、「2つのステーションが近接している場所」を目指すようにルート設計をしていきます。**めんどくせえ！**

今気づいたのですが多摩川駅のステーションは孤立しているので、ここで自転車を返却した場合**歩いて多摩川を渡る羽目になっていた**らしいです。災い転じてチャリとなす……(？)

![](/blog/9e65fb66acd659e5.jpg?w=3675&h=2756&th=2ucNFYIGmYhJdXhcmHeZZq2QuQqY&lat=35.60389&lng=139.66221&dir=195)

急ぎます。

![](/blog/8878e1cf2c379596.jpg?w=3024&h=2268&th=necFDYJqwGRPlHuWh_pWhEugqzDp&lat=35.60217&lng=139.65672&dir=179 "あんかKさんの親戚 <small>(よく見たら有名人からお祝いが来ているな……)</small>")

![](/blog/5a49c7a16ad0c61a.jpg?w=1024&h=768&th=XNcFHYQEhnhsUnZrZah2aMiYgFsI&lat=35.60185&lng=139.65620&dir=291 "デカい下り坂")

このあたりは結構なアップダウンがあります。電動自転車じゃなければキレていました。

![](/blog/830e9d5acf5e0fbb.jpg?w=1024&h=768&th=2ucJHYJCjXdvlXd5Z5aIhq-49Ft8&lat=35.59899&lng=139.65368&dir=142)

## 13:30 🚲 ファミリーマート 世田谷玉堤店

![](/blog/1021a4b98bd21015.jpg?w=1024&h=768&th=mecJHYRXhnmPeHaKd6eJh1qglAY5&lat=35.59758&lng=139.65269&dir=233)


```use-component
component: finishRental
times: 2nd
start: 12:54
finish: 13:30
station: ファミリーマート 世田谷玉堤店
total-price: 360
```

**6分超過**で返却しました。悔しい！！！！！2回目にして既に敗北しています。

- きちんとルート設計をする
- 写真は撮り過ぎない
- ステーションの密集している場所を選んで通る

などの教訓が得られました。これを活かして次回以降は30分を超えないように返却したいところです……**しかも30分超えると+100円されますからね！！！！！！！！！！！**

ノルマ達成できないと100円のペナルティ (※) が発生するあたり、ちょうど良いゲーム性で面白いので皆さんもやってみてください♪

<small>※勝手にペナルティと言っているが、実際は15分ごとの延長料金であってペナルティではない</small>

![](/blog/d01569b2b49b349f.jpg?w=1024&h=768&th=nOcJFYJpandflmitZ3iGl95g0Q0I&lat=35.59759&lng=139.65269&dir=78)

次に自転車を借りるステーションは奥に見えるローソンです。**近い！**
これにはジョー・バイデンもにっこり


![](/blog/6a0896803ac45e1c.jpg?w=1024&h=768&th=GvgFHYQ0_KSaaJhmhme7iteQdg56&lat=35.59750&lng=139.65303&dir=21 "なんかいい路地bot")


## 3rd Ride: ローソン 世田谷玉堤一丁目店

![](/blog/9b38148d87f3e35e.jpg?w=4032&h=3024&th=XwgGDYI3MKmE1FhlmCddlwCSQjBI&lat=35.59729&lng=139.65358&dir=103)

30円引きのLチキが売っていたのでエネルギー補給をします。お腹も空いていたし、**100円のペナルティも食らったばかり**なので助かります。

ローソンの自分で取るタイプのホットスナック、大抵冷めているイメージだったのですが、ここの店舗のは普通にアツアツで良かったです。作りたてだったのか……？作りたてで30円引きするな

![](/blog/1feb913a97251085.jpg?w=1024&h=768&th=HQgGFYKmm3h9eVd_d5SKZqd_vf3G&lat=35.59729&lng=139.65361&dir=343)

エネルギー補給も済んだので、自転車に乗って次の場所へ向かいましょう！

```use-component
component: startRental
times: 3rd
start: 13:46
station: ローソン 世田谷玉堤一丁目店
```

```use-component
component: timeLimit
start: 13:46
current: 13:46
```

![](/blog/403ec0acd281481f.jpg?w=1082&h=1395&th=OPgBDQDopypW6Vb-W6k2l09phqWQ)

さて3回目のライドが始まりました。今回は武蔵小杉駅と元住吉駅の間の**中原平和公園**を目指します。
このあたりは**そこそこステーションが密集している**こともありますし、そもそも Google マップは「20分で着く」と言っているので絶対間に合うでしょう。**でも前回も20分で着くって言ってなかったか……？**

写真を撮るペースを落として急げば大丈夫！そういうことにしておきます。

```use-component
component: timeLimit
start: 13:46
current: 13:48
```

![](/blog/c286677205da87c4.jpg?w=1024&h=768&th=m-cNHYI6h4evd4h6eEiXdmiAhQZo&lat=35.59475&lng=139.65202&dir=244)

多摩川に出ました。ここは数年前に[調布から羽田空港まで歩く会](/blog/haneda-walking)で通った道です。懐かしいですね。

![](/blog/52179d16e93eba3d.jpg?w=3105&h=2329&th=HdcRNYaGh4hvd3iCiHiHeodwaAiX&lat=35.59310&lng=139.65535&dir=178 "そのときもこんな感じの景色を見ましたな")

![](/blog/35173cfa01a47224.jpg?w=1024&h=768&th=YPgJFYSqh2hrlXh5avd2aM2CwAkp&lat=35.59310&lng=139.65538&dir=131)

盛り上がっている道路で川は見えませんが、川沿いを走っていきます。

![](/blog/17fa6dd141381df2.jpg?w=1024&h=768&th=H9cJNYaUp4h_eHhsd1Z2dIVgVQdn&lat=35.59091&lng=139.66398&dir=162)

## 14:00 🚲 丸子橋

```use-component
component: timeLimit
start: 13:46
current: 14:00
```
![](/blog/c38604903bf20bd0.jpg?w=1024&h=768&th=3_cJHYRGpnV_poa3ZWh0ZmZwdAZW&lat=35.58568&lng=139.66989&dir=220)

多摩川駅のすぐそばの橋、**丸子橋**に来ました。ここから多摩川を渡ってそのまま道なりに進み、中原平和公園に向かいます。

```twitter-archived
id: 1733716241301582117
name: 淵野アタリ
userid: ebioishii_u
date: 2023-12-10
tweet: <b>不思議な形の足をしてますね、サイボーグ？</b>
```

**今日は自転車なんだって！！！！！！！！！！！**

```use-component
component: timeLimit
start: 13:46
current: 14:03
```

![](/blog/d38206e81d023ebb.jpg?w=1024&h=768&th=XfgJDYIGlmpZiXpvhqhZi_2bFGC4&lat=35.58271&lng=139.66410&dir=206)

進みます。

![](/blog/c5b3e6a67ef2bbd5.jpg?w=1024&h=768&th=3vcFDYKcxImfSKh8aHmoc7swkwoz&lat=35.58039&lng=139.66404&dir=217)

このあたりは三軒茶屋周辺と違って歩道が自転車通行可になっています。走りやすくてありがたいです。
でもまあ、どこでも走れる徒歩の方が万能だよなあ、と改めて思い知らされています。

```use-component
component: timeLimit
start: 13:46
current: 14:11
```

![](/blog/bb95474742adec67.jpg?w=1178&h=1179&th=OAgCDwL4rZV4VnqDmGhoxmeDfTP4JUYP)

さて、**またしても時間が足りなくなってきました**。学習しろ！

**中原平和公園はギリギリ間に合わなそう**という時間になってきています。ここは一旦公園の方を諦めて、**セブンイレブンの方へ向かう**ことにします。微々たる差のようにも思えますが、1秒の差が100円のペナルティの付く付かないを分けてしまいます。

```use-component
component: timeLimit
start: 13:46
current: 14:13
```

```horizontal-images
![](/blog/75ab8e4e35c12e48.jpg?w=1024&h=768&th=necJHYRYlWWfeGiJiWenl5iggAkp&lat=35.57296&lng=139.65908&dir=276)
![](/blog/2b5bf8b03d8c3c63.jpg?w=925&h=694&th=ewgCDYDguksotVWqQ3ibihW_ZqB6)
```

```centering-with-size-bold
1.7em
おい！！！！この信号変わらないんだけど！！！！！！
```

残り3分だってのにいつまでも信号が変わりません。**キレそう！！！！！！**

実はここまでの道のり、すべての信号で赤信号にひっかかっています。この流れだったので「知ってた！！！」という感じではありますが、ここまで徹底するんだという感じです。許せね〜〜〜


## 14:18 🚲 セブンイレブン 川崎市ノ坪⻄店

![](/blog/90938fdff1ba6990.jpg?w=1024&h=768&th=XAgGFYJWp2lvlYhLdZeneJJvV_mn&lat=35.57295&lng=139.65817&dir=342)

```use-component
component: finishRental
times: 3rd
start: 13:46
finish: 14:18
station: セブンイレブン 川崎市ノ坪⻄店
total-price: 590
```

結局今回も超過してしまいました。**2連続で敗北**しています。

実は信号が青に変わったあとも**ステーションの場所が分からず迷いまくってたのでどっちにしろ死んでいた**という感じです。
もっと近い場所を目的地に設定しようね。

```twitter-archived
id: 1733718361870315924
date: 2023-12-10
tweet: 今日のレギュレーションは<br><br>- 自転車は30分以内に返却する<br>- 同じステーションで自転車を乗り換えない<br><br>です。<b>今のところ2回時間制限守れなくてレンタサイクル会社に罰金を支払っています。</b>
```

ところでこの記事の冒頭ではこんなことを言っていました。

> Google マップも**3時間**で着くと言っています。いや〜〜〜〜〜流石に目標設定間違えましたね！このままいけば「苦行」でなくなるので困っちゃいますね！

それとこちらの地図をご覧ください。

![](/blog/3ea3b474abead8c5.jpg?w=1419&h=1846&th=uOcFHQZveU14Z3h3eWaYd09M99NT)

11時に開始してから**3時間**が経過していますが、**未だ 1/3 も進んでいません。**
**あと 6 時間以上かかる！？！？！？** 絶望してきました。**自転車だからと完全に舐めていました。**

よく考えてみれば

- よく写真を撮る
- 30分で自転車は降りる (1回しかできてないけど)
- ステーション間の移動は徒歩
- 次に向かうステーションは戦略を練って決める必要がある
- そもそも Google マップの出してくる到着予想時間が短すぎる

といういくつもの遅延要因があり、**到底 3 時間で終わるわけがありませんでした**。終わっています。

「このままいけば「苦行」でなくなるので困っちゃいますね！」と言ってたのも過去の話……**今この瞬間、苦行が始まったのです。**

## 14:21 🚶 中原平和公園へ向かう

![](/blog/614f396857c73e2d.jpg?w=970&h=1469&th=eggCDQL4V394V1amlIZo1zULv7Fw "スクリーンショットは後日撮影したもの")

次のステーションへはそこそこ離れていますが仕方ありません。**歩きます。**

どうせ30分超過するのならば最初から平和公園の方に行くべきでした。悔し〜〜〜〜

![](/blog/79217e94c5e758ba.jpg?w=1024&h=768&th=nQgGFYJsT3paqIVsqoZmdjWfaOBa&lat=35.57283&lng=139.65812&dir=257)

![](/blog/133710291005e55f.jpg?w=1024&h=768&th=XwgKFYL8Z4h7Z4hzh4qZdnh_ZvVX&lat=35.57239&lng=139.65797&dir=130 "こういうトンネル好き")

![](/blog/5f786e307ffde148.jpg?w=1024&h=768&th=XggOFYKXhod_hniZeKZ3iVZjcCgF&lat=35.57150&lng=139.65786&dir=333 "橋のすぐ下を通る川")

![](/blog/32d82e3ecbc28959.jpg?w=1024&h=768&th=GfgNFYJYqJaPh2dLd3iWiIyAwwo5&lat=35.57144&lng=139.65779&dir=199)

遊歩道を歩いていきます。一人だとやることもなくて虚無です。

![](/blog/1edd7c99139b6e5d.jpg?w=1024&h=768&th=WAgGDYB3iFWFiWh_dSZ1kouUb1L6&lat=35.57035&lng=139.65833&dir=92)

そういえばこの企画をやる前、きゅ〜さんに<b>「一人で歩くことも苦行ですよ」</b>と言われたのを思い出しました。確かにそうですけど、一人だと書くこともないので**読者も私も両方虚無**という誰も得しない状況になっています。

![](/blog/363faffe1aac44df.jpg?w=1024&h=768&th=mvgFFYJKp2bJdnpveKhlqfl2kB9a&lat=35.57028&lng=139.65833&dir=159)

なんでこんなことに貴重な休日を溶かしてるんだろう……

![](/blog/51e077b5986b4ed7.jpg?w=1024&h=768&th=VkkKLYihppdPeWiFl3aIdy-q9dJZ&lat=35.56986&lng=139.65852&dir=177)

「紅葉見に行こうよう！」ということかもしれません。

![](/blog/54b3c016638f470e.jpg?w=1024&h=768&th=W9cRLYZZanh_hoeGeFiHd5RQVQlm&lat=35.56948&lng=139.65875&dir=172)

やっと<ruby><rb>歩道橋</rb><rp>（</rp><rt>面白いもの</rt><rp>）</rp></ruby>が出てきました。**ハッピ〜〜〜〜**

![](/blog/de92b1d4b25ce5cc.jpg?w=1024&h=768&th=HggKNYqHuXePZ3duiJd3dIdghAdW&lat=35.56914&lng=139.65860&dir=145)

![](/blog/5868e78c7e29bc1b.jpg?w=1024&h=768&th=WggGFYT2lVUJrmWte9d4dToQhgVR&lat=35.56851&lng=139.65850&dir=102)

```next-page
そしてまた自転車に……
```

<!-- page break -->

## 4th Ride: 川崎市中原平和公園1

![](/blog/d6486833421e0ff5.jpg?w=1024&h=768&th=mAgOFYKXh3iQeIiZh4iHdpVwbAqY&lat=35.56782&lng=139.65811&dir=164)

来ました。来なくていいよ……もう徒歩もしたくないし、自転車にも乗りたくないです。
特に自転車は**乗った瞬間 30 分のタイマーがスタートする**ので徒歩と違ったプレッシャーがのしかかります。
こんなことやっても良いことないからやめた方が良いですよ。

![](/blog/7e5ef79bcb296ad1.jpg?w=1024&h=768&th=FPgNDYJQi5ZKl2d2mHZ5h0vQowd6&lat=35.56777&lng=139.65815&dir=237)

そんなことを言っててもこの企画から逃れられるわけではないので乗ります。

```use-component
component: startRental
times: 4th
start: 14:35
station: 川崎市中原平和公園1
```

```use-component
component: timeLimit
start: 14:35
current: 14:35
```

![](/blog/b856fb7ac76584d2.jpg?w=912&h=1382&th=OQgCDQDXya4IdoTNnFk2poa_YfIn)

こんな感じで行きます。また「20 分かかる」らしいですが、今回は川沿いを走るので流石に間に合うと思います。

![](/blog/b2da054f82b2583b.jpg?w=1024&h=768&th=mxgGHYYkm1Z_cYebhehqfISAOQiZ&lat=35.56678&lng=139.65741&dir=220)

そういえば目的地への道案内には Apple マップを使って Apple Watch に地図を出させています。
iPhone を出さなくてもすぐ確認できるのでめちゃ便利です。苦しみを減らす機能も実装して欲しいです。

```use-component
component: timeLimit
start: 14:35
current: 14:38
```


![](/blog/131887bd4d24b592.jpg?w=1024&h=768&th=3PcFDYJtlpmPZWh9hWp4d6FSAEc3&lat=35.56492&lng=139.65647&dir=176)

ここから川沿いを走っていきます。信号がないのでスムーズに走れるはずです。

![](/blog/0e8adc32a66be27b.jpg?w=1024&h=768&th=XecNJYRoeId_hnd5eIiXhrZhYAsH&lat=35.55910&lng=139.65803&dir=170 "「二手に分かれましょう！(幻聴)」")

```use-component
component: timeLimit
start: 14:35
current: 14:48
```

![](/blog/83d51f42d4dc277a.jpg?w=1024&h=768&th=2ucJJYQreYePlndpiFelaXZgRgd2&lat=35.55184&lng=139.65783&dir=202 "走りやすい道")

ずっと街中を走っていたので、こういう道が出てくると嬉しくなりますね。走りやすいです。

![](/blog/b6ca681b94a64da7.jpg?w=1024&h=768&th=XdcNPYiFh4hvh3eFeDh4iYdwhwiG&lat=35.54611&lng=139.65553&dir=172)

せっかく走りやすい道なのですが、自転車がハズレで**ガコンガコン**と大きな音を立てながら走っています。**最悪**、さっさと返却したいです。

```use-component
component: timeLimit
start: 14:35
current: 14:55
```

![](/blog/c21d596d4c0af748.jpg?w=1024&h=768&th=mucRJYZmeXh_d4h1eEiIh3VgVQdm&lat=35.53910&lng=139.65386&dir=210)

大きめの川に出ました。**鶴見川**のようです。

![](/blog/02d1d23fd1e0ffd2.jpg?w=1024&h=768&th=m-cNJYaUiHhvd3eEd1iXhqVQRApV&lat=35.53860&lng=139.65315&dir=193)

日がだいぶ沈んできています。私は金沢八景に着けるのでしょうか……

## 15:02 🚲 ローソン 横浜樽町三丁目店

```use-component
component: timeLimit
start: 14:35
current: 15:02
```

![](/blog/2b7192c3c7139d4c.jpg?w=4032&h=3024&th=HQgGDYBnhYmuene_lKWMaQKYRXA3&lat=35.53145&lng=139.64508&dir=30)

ステーションに着きました。**返却！返却！**

```conversation
私: 返却します！！！！(自転車の返却ボタンを押す)
自転車: (ランプが赤く光る)
私: おい！<b>返却完了にならねえ！</b>何！？アプリで返却します！
アプリ: **通信エラーです**
私: **おい！！！！！！！！！！！！！！**
```

**せっかく3分前に着いたのに！！！！！** おいおいおいおい

祈りながらアプリの再起動を繰り返します。

```use-component
component: timeLimit
start: 14:35
current: 15:03
```

アプリの再起動を繰り返したり、**スマホを空中でブンブン振ったり**しているとようやく……

```use-component
component: finishRental
times: 4th
start: 14:35
finish: 15:03
station: ローソン 横浜樽町三丁目店
total-price: 720
```

なんとか返却できました。今回こそ間に合いました。**あぶね〜〜〜〜〜**

私のドコモ回線が重いのか、HELLO CYCLING のアプリがしんどいのか分かりませんが、本当にヒヤヒヤするのでやめてほしいです。

HELLO CYCLING のアプリ、返却予約のロードが異常に遅かったり、ところどころ動作が怪しいのでエンジニアの人なんとかしてくださいという気持ちです。多少値上げしても良いからまともに動くものを作ってくれ……😭 **(この前それで電車乗り損ねて研究室のゼミに遅刻しかけたので)**(ギリギリで行動するな)

![](/blog/b2cc2d8e4e69862d.jpg?w=1024&h=768&th=H-cJFYJXinafmHd6eohphv3BxA0r&lat=35.53142&lng=139.64505&dir=58)

ということでローソンを後にします。次行くぞ！

![](/blog/f2068d6da78fc59f.jpg?w=1024&h=768&th=YAgKFYAIhnavUlaOd5aVdu9qcp1g&lat=35.53135&lng=139.64740&dir=24 "🐸")

## 15:06 🚶 イオン駒岡店

![](/blog/fa70c9f3e2c6fd18.jpg?w=1024&h=768&th=3dYJRYjMiHVHdJeQiJiHiHtw6AeY&lat=35.53131&lng=139.64766&dir=53)

お久しぶりです、イオン巡りのお時間です。**響け！ユーフォニアムコラボクリアファイルの回収**にやってきました。

アイスコーナーに行き、クリアファイルがぶら下がっているかを確認します。
**このへんにオタクが住んでいなければ**残っているはずですが果たして……

<div style="height: 30vh"></div>

![](/blog/a470793f8afd97eb.jpg?w=4032&h=3024&th=mRgKHYS7u2WviWtld4hoqImqsIUJ&lat=35.53139&lng=139.64779&dir=31)

**ダメでした……**。やはりオタクはどこにでも存在しているようです。**悔しい〜〜〜！！！**

また次回のイオン巡りの回でお会いしましょう。

![](/blog/4f3f8e42d1bb244b.jpg?w=1024&h=768&th=H_gFDYJHllh-Y4h6daemMO99-d14&lat=35.53126&lng=139.64521&dir=202 "モグラの石像")

## 5th Ride: 綱島温泉 湯けむりの庄

![](/blog/59841d751f8eb9d9.jpg?w=1024&h=768&th=G_gJFYA1aIdfhYe_h7h6ipC1Cobp&lat=35.53118&lng=139.64474&dir=163)


**綱島温泉 湯けむりの庄**に来ました。といっても例のごとく自転車を借りに来ただけです。

ここには自転車が**2台**しか停まっておらず、しかも片方は**例のかっこいい自転車**でしたので危なく自転車を借りられないところでした。安い自転車が残っていて良かったです。

それでは5回目のライドを始めていきましょう。

```use-component
component: startRental
times: 5th
start: 15:19
station: 綱島温泉 湯けむりの庄
```

```use-component
component: timeLimit
start: 15:19
current: 15:19
```

![](/blog/c1a9f7735fc967a4.jpg?w=1383&h=1175&th=eQgCBoCku-rAv0eGeniHqE2FlavweZg)

今回は**新横浜駅**を目指します。地図アプリは今回も「20分」で着くと言っていますが、まあ今回も川沿いを通るので間に合うでしょう。若干このルートは遠回りですが、市街地はどんなトラブルが待ち構えているか分からない **(信号とか、信号とか、信号とか)** のでこちらのルートの方が安全でしょう。

![](/blog/4cdf2a073604b7d0.jpg?w=1024&h=768&th=XQgKFYKLpITflXaJd2eFYvORVQ5Z&lat=35.53151&lng=139.64086&dir=181)

川の方へ向かって走っていきます。

```use-component
component: timeLimit
start: 15:19
current: 15:26
```

![](/blog/8db4e4fd17c6385d.jpg?w=1024&h=768&th=nhgOFYSJh3ivd4eLd6iIevldoL4G&lat=35.53353&lng=139.63264&dir=270)

川沿いの道に出ました。ここからは走りやすいコースなので安心です。電動アシストのパワーも借りて、**スイスイ**走っていきます。

**スイスイ………**

………

![](/blog/00954ce020e41738.jpg?w=1024&h=768&th=WggGDYJ7V1mfeHdsiGd5Z_VCex-h&lat=35.53295&lng=139.63981&dir=271)

<p style="font-size: 1.7em; text-align: center; letter-spacing: 0.7em; font-weight: bold">
バッテリー0%
</p>

**嘘だよな……？**

スイスイ楽しいはずの川沿いコースが今この瞬間、<span style="font-size: 1.5em">**重い自転車と共に走る苦行コースと化しました**。
<span style="color: red">***苦行チャンス！！！！！！！！！！！！！！！！！！***</span>

</span>

**バカがよ〜〜〜〜〜〜〜〜**


![](/blog/a461efbe5a0be06e.jpg?w=1179&h=1147&th=uwgGF4Kq9Jxpl4d4h9d0-njSCEV5UJQG "バッテリーがカスな自転車の例")

アプリではバッテリー残量が確認できるので、**バッテリーがカスの自転車**は選ばないようにしましょう。**(1敗)**

```use-component
component: timeLimit
start: 15:19
current: 15:29
```

![](/blog/e3a6b085e2b8be9a.jpg?w=1024&h=768&th=GQgSHYRoiHd_hnh4eGeIdVgwkAYT&lat=35.53353&lng=139.63264&dir=227)

教習所がありました。

![](/blog/e6efb3d8222d2094.png?w=1484&h=342&th=zfcBAoBLNVaFdwiXOp9SDNY)

GitHub Copilot にバカにされています。

![](/blog/f5db7fba194f1975.jpg?w=1024&h=768&th=mxgOLYh4h3ePh4eOh9d4ioVwaQiH&lat=35.53353&lng=139.63266&dir=199 "2階建てバス")

**2階建てバス**がありました。これ教習車！？送迎バスかもしれません。送迎バスだとしてもだいぶ珍しいですね……

```link-embed
https://www.koyama.co.jp/yokohama/
```

サイトを見た感じ**そういうオブジェ**っぽさがあります。流石にそうか……

```use-component
component: timeLimit
start: 15:19
current: 15:33
```


![](/blog/7bb6c2adb2e66f17.jpg?w=1024&h=768&th=WPgNHYRYh3iPd4h6iGeIhGpzoBYH&lat=35.53415&lng=139.62037&dir=234)

進みます。

![](/blog/417bd272e32ca1ae.jpg?w=3703&h=2777&th=39cNRYqWd3dvh4iEd1iId5dgZQhm&lat=35.51606&lng=139.61990&dir=183)

自然の中を走っていると突如**大きな建物が密集している場所**が現れました。
いきなり異質なものが出てきた感じで面白いです。

![](/blog/1ce63f1907b70a64.jpg?w=1024&h=768&th=VwgSJYRqd4ePd4d0eEiHiGqSsAYJ&lat=35.51495&lng=139.61975&dir=256)

まわりの風景はこんな感じです。

![](/blog/0a955c0780e996e3.jpg?w=1024&h=768&th=IugVLYaIiIiPiHd0d3eHiHiAdAhI&lat=35.51306&lng=139.61764&dir=311 "そり立つ壁 (SASUKE 1st Stage)")

```use-component
component: timeLimit
start: 15:19
current: 15:45
```

![](/blog/031cd5eadd9991c1.jpg?w=3859&h=2894&th=necJFYKKpaifVml7eFmIeKhhgAom&lat=35.51195&lng=139.61805&dir=144)

川沿いのコースを抜け、**新横浜のビル群**に出ました。

目的のステーションまでは残り**800m**、残り時間は**4分**です。信号待ちがあることを考えると間に合うか、間に合わないかの瀬戸際です。**さて、どうする……！**

![](/blog/305f3dc118c3b2d1.jpg?w=1024&h=768&th=HvgFDYBhl3hxd3jPh7dnVqifKPlp&lat=35.51199&lng=139.61807&dir=147)

```centering-with-size-bold
1.7em
おや？
```

## 15:47 🚲 ファミリーマート 新横浜三丁目店

![](/blog/fadd945b14cdb800.jpg?w=1024&h=768&th=HAgGDYLFfEvYhrYwqVXlOVjfycuf&lat=35.51169&lng=139.61833&dir=265)

```use-component
component: finishRental
times: 5th
start: 15:19
finish: 15:47
station: ファミリーマート 新横浜三丁目店
total-price: 850
```

なんと、**目の前にステーションが現れた**のでギリギリ間に合いました。**神！！！** ありがとう〜〜〜〜

ちなみに2回の信号待ちでかなりギリギリになりました。危なすぎる、やはり信号のある市街地は時間がかかるということを認識しておいた方が良さそうです。

---



![](/blog/9f02c0a5178eb729.jpg?w=4032&h=3024&th=IggKFYQIrnybhIl2aGeIh7BVCGiU&lat=35.51177&lng=139.61798&dir=347)

しばらく何も食べていなかったので一旦休憩します。ファミマで色々買ってきました。

![](/blog/cb102ea19c10ea02.jpg?w=786&h=1188&th=NecBDQK4mEqJB4u2c69zR7Kkv3RQ)

徒歩部後援会 (？？？) の **[mato1370](https://twitter.com/mato1370) さんにギフト券をいただいた**のでこちらを使わせていただきました。いつもありがとうございます😭

![](/blog/01f97dae75023dd5.jpg?w=1179&h=1653&th=OggCDQL5ep5zJma5m0p22QlhpjBW)

食べる場所がないので、ステーションまでの移動も兼ねてひとまず**新横浜駅**まで歩きましょう。

![](/blog/25ecb137c5eb52dd.jpg?w=1024&h=768&th=GQgGDYI2iHR9ZnmfaFZKbCtfh_SU&lat=35.51121&lng=139.61842&dir=30 "横浜アリーナ")

![](/blog/c686b6c10917583e.jpg?w=1024&h=768&th=HRgGDYQun9gJmZpWLolKmfSOBZwp&lat=35.51128&lng=139.61898&dir=164 "確かに横浜アリーナ行った全人類がトイレ借りにきたら嫌すぎる")

![](/blog/0ace5585c044347d.jpg?w=1024&h=768&th=3vcFFYIvima_hmeOeWd2ce2i0A4J&lat=35.51021&lng=139.61947&dir=101)

歩道橋がありました。

![](/blog/c807b125ce5d11a1.jpg?w=1024&h=768&th=3fcFFYJhc2iMV4cQl3dBZY-m9lhb&lat=35.51079&lng=139.61936&dir=126)

若干遠回りですが渡ります。**面白すぎ！**

![](/blog/9d4b9634b3378f1f.jpg?w=1024&h=768&th=IQgKDYKAlYlnaHeeepd5g5WLYKkI&lat=35.50984&lng=139.61892&dir=198)

```use-effect
const famima = document.getElementById('famima')
let interval = null;
let count = 0;

// viewport に入ったら実行開始
const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) {
    interval = setInterval(() => {
      count++;
      famima.insertAdjacentHTML('beforeend', '!')
      if (count >= 1200) clearInterval(interval);
    }, 10);
  }
});

observer.observe(famima);

return () => {
  observer.disconnect();
  clearInterval(interval);
  famima.innerHTML = 'ファミマ!!';
}
```

<p style="height: 200px; overflow-y: hidden; line-break: anywhere">
<span id="famima" style="font-weight: bold">ファミマ!!</span>がありました。
</p>

![](/blog/67c01bae6867cc5c.jpg?w=1024&h=768&th=HPgFDYJ_h4ddhohbe6Zpixx_SpB6&lat=35.50899&lng=139.61778&dir=257)

円形の歩道橋がありましたが、残念ながら今は上れなさそうでした。残念だなあ😭

## 16:05 🚶 新横浜駅

![](/blog/09979acd2c46b495.jpg?w=3683&h=2762&th=WQgKFYJqdXmaV4ePaMeGend4gGUG&lat=35.50834&lng=139.61793&dir=121)

**新横浜駅**に到着しました。

![](/blog/9649fe4a1cb7c3f7.jpg?w=3411&h=2558&th=JAgKFYSAj3VamIiDidaXlWC1C2W7&lat=35.50848&lng=139.61814&dir=353)

良い感じのベンチがあったので休憩します。
まだ先は長いです。エネルギーを胃に突っ込みましょう。改めてmato1370さんありがとうございました😭

さて、現在地を確認します。

![](/blog/40174197fb80b6f0.jpg?w=1419&h=1846&th=uOcFHQZveU2Id3h3eWWIhz9M99NT)

```centering-with-size-bold
1.7em
開始から5時間でまだ半分
```

嫌になってきました。**最悪終電とバトルする**ことになるのを覚悟し始めました。いやいや、それは大袈裟でしょう……？


## 6th Ride: ファミリーマート 港北篠原町店

![](/blog/80e0325aa983b964.jpg?w=1024&h=768&th=3vcNFYJ0eHePd3d5d4d3iHSSgAob&lat=35.50769&lng=139.61840&dir=75)

イヤイヤ言ってても終わりません。**走るしかないんです……。**

6回目のライドを始めていきましょう。

```use-component
component: startRental
times: 6th
start: 16:30
station: ファミリーマート 港北篠原町店
```

```use-component
component: timeLimit
start: 16:30
current: 16:30
```

![](/blog/49522c9a705903b3.jpg?w=1382&h=1997&th=OQgCBQDzlfZeaFSHZmJVOio0AHVH)

今回はこんな感じで行きます。過去実績的に 5km なら余裕でしょう。

![](/blog/d3f41221bac8f838.jpg?w=1024&h=768&th=IPgJDYJoZ4d_iYZvanaGeHR_COaG&lat=35.50754&lng=139.61845&dir=232)

**開幕現れるデカい坂**、電チャリじゃなかったら許していません。
電動自転車なのでウキウキでのぼります。

![](/blog/1cdb4a12876b4bad.jpg?w=1024&h=768&th=4gcOHYSEiohviIiVd4h5h4iAZAlY&lat=35.50671&lng=139.61785&dir=354)

登り切るとこんな景色が見えます。下には駅のホームが見えて不思議な感じがします。ホームを駅の敷地外から見下ろすこと、あまり無くないですか？


![](/blog/09b6fe57f641a38d.jpg?w=2527&h=1895&th=YAgGFYKWCqalqYgzjEl6QQaLVLBH&lat=35.50394&lng=139.61819&dir=221 "冷食の自販機")

```use-component
component: timeLimit
start: 16:30
current: 16:37
```

![](/blog/06d8c3e07b490d43.jpg?w=4032&h=3024&th=GggODYJVh3hvdodneWeHiN_Z82wO&lat=35.49833&lng=139.61790&dir=203)

進みます。

自転車の記事を書くときは、赤信号のときに「進みます」写真を撮れば時間短縮できて良いということを学習してきました。と思ったのですが、**赤信号の写真と共に「進みます」と書くのはいろいろとマズい気がします**。

![](/blog/49453cbd66c678df.jpg?w=1024&h=768&th=XQgODYB1h4mPiYhsh1d3hJdgYgYG&lat=35.49668&lng=139.61731&dir=174)

**進みません。**

## 16:40 岸根公園

```use-component
component: timeLimit
start: 16:30
current: 16:40
```

![](/blog/0332c1eb0ea2c30a.jpg?w=1024&h=768&th=GwgKDYJZd4ieh4h_iLiHZUVpUKUG&lat=35.49615&lng=139.61714&dir=251)

意外と良いペースで来ているのではないでしょうか。やはり無闇矢鱈に写真を撮るのはやめた方が良いですね。

![](/blog/3b2eac74dd4be7ca.jpg?w=1024&h=768&th=XQgKFYJrmHePdniMiNeYa5V0UEkI&lat=35.49605&lng=139.61701&dir=144)

本当はこの道も通りたかったのですが、自転車なので無理でした😭 
寄り道を楽しみたいなら、やはり自転車より徒歩の方が良いらしいです。

![](/blog/f255a38f238e3420.jpg?w=1024&h=768&th=UQgKDYBGqXaPhXhneWeIduOSQP0H&lat=35.49546&lng=139.61587&dir=197)

「**漏れも遊具で遊びたいよ〜😭** (大人はダメ！！！！)」とキッズの人たちを横目に進みます。

![](/blog/bef2402e382e6677.jpg?w=1024&h=768&th=UwgGDYAOZcCJyk3ra8hGd78294nI&lat=35.49546&lng=139.61586&dir=254)

目の前には**バカ長い坂**が続いています。電チャリじゃなかったら許していません (2)。


```use-component
component: timeLimit
start: 16:30
current: 16:43
```

![](/blog/26ce52a96e6583c7.jpg?w=1024&h=768&th=GQgKDYAYl4h_ZYhbdqeImoFiMJoF&lat=35.49621&lng=139.61241&dir=313)

公園横の道路を走っていれば公園の中に案内してもらえる、というわけもなく住宅街にぶち込まれました。おーん😭 もっと公園の中も見たかったですが、今回はあまりに時間がないのでスキップします。**無理な計画はやめよう！**

![](/blog/d52a01066528af3f.jpg?w=3676&h=2757&th=UAgKDYILdXifUIltdbeHaBiPS_O2&lat=35.49729&lng=139.61003&dir=258 "なんかいい路地bot")

随分と高いところに来てしまいました。遠くには**富士山**も見えて景色が最高です。

![](/blog/73e4ad265abba17b.jpg?w=1024&h=768&th=DwgWFYJqeYevhoiLh4h3dnqvqveZ&lat=35.49657&lng=139.60980&dir=264 "富士山 (別の場所から)")

```use-component
component: timeLimit
start: 16:30
current: 16:47
```

![](/blog/92b0e5a4243a2cc1.jpg?w=1024&h=768&th=WAgKFYBLqDdfhIuLl5poZp9YmPlz&lat=35.49702&lng=139.60990&dir=218)

進みます。**富士山の写真を撮っていたらめちゃくちゃタイムロスしました。**

![](/blog/59fdeb658b522909.jpg?w=1553&h=1165&th=XAgKHYJIeIifhoiOdrd4iFiPavaX&lat=35.49377&lng=139.60905&dir=277 "こういう分かれ方してる道路好き")

```use-component
component: timeLimit
start: 16:30
current: 16:56
```

![](/blog/e4e95d059ac81c24.jpg?w=1024&h=768&th=mggOFYJlmHePd3d6eXeHlIeQMiUG&lat=35.49090&lng=139.60714&dir=208)

大通りに出てしばらく走りました。たぶんあと**2km**くらいはあって**圧倒的にピンチ**です。もう少し近くに**退避できそうなステーション**がないかどうかを調べます。

![](/blog/43f9f76e633efabd.jpg?w=1179&h=1380&th=OvgBDgBZ5NJni0lTR9dZz-bHi0C9BOA)

近くにステーションがあるそうです。こちらに急いで向かいます！！！！

## 16:59 ファミリーマート 横浜片倉町店

```use-component
component: timeLimit
start: 16:30
current: 16:59
```

![](/blog/d5b3f646efa9e08b.jpg?w=1024&h=768&th=VwgODYDTpoh_d4dpdod3iPitVp8W&lat=35.48380&lng=139.60218&dir=250)

**来た！！！！！！！キタキタキタ、来ました！！！！**

残り1分でギリギリの返却です！！！！**アツい！！！！！！**<br>
手前の駐輪スペースに止めて返却ボタンを押します。

```conversation
自転車: **(ランプが赤く光る)**
私: おい！<b>何！？！？また通信エラー！？！？！？こんなときに！？</b>
私: 急げ、急げ、アプリを開きます、まだ大丈夫、まだ大丈夫
アプリ: **このステーションには返却できません**
私: **おや？**
```

![](/blog/faf0efeac8811a5d.jpg?w=1179&h=892&th=_fcBBYCgZtuVa5Z-dldluoWaT8j6)

```centering-with-size-bold
2.5em
駐輪可能 0
```

**3度目の敗北が確定しました。**

おそらく、適切でない場所に返却している人がいたのでしょう。だから空きがあるように見えて、空いてなかったのですね。ぬか喜びでした。

![](/blog/43f9f76e633efabd.jpg?w=1179&h=1380&th=OvgBDgBZ5NJni0lTR9dZz-bHi0C9BOA "再掲")

しかし、幸か不幸か、このとき<u>返却可能な</u>最寄りのステーションはもともと行こうとしていたステーションだったので、なんか、こう、**試合に勝って勝負に負けた……** みたいな状態になっています。なんか違う気がする

いまいち納得いっていませんが、そちらの方まで自転車でスキップします。

![](/blog/3d61e7fe72dba2b2.jpg?w=1024&h=768&th=EwgGHYInBrGDh7YQTq0st4mAcQgo&lat=35.47890&lng=139.60110&dir=150)

## 17:05 🚲 三ツ沢上町駅自転車駐車場

```use-component
component: timeLimit
start: 16:30
current: 17:05
```

![](/blog/85bf6e44db89e764.jpg?w=1024&h=768&th=UggKDYB9aXeKh4dgl1l0d6qTwD0I&lat=35.47634&lng=139.60168&dir=299)

ということで、**三ツ沢上町駅自転車駐車場**に来ました。返却します。

```use-component
component: finishRental
times: 6th
start: 16:30
finish: 17:05
station: 三ツ沢上町駅自転車駐車場
total-price: 1080
```

もう超過しないようにしたい、もう超過しないようにしたいです。**お金の無駄なので**

HELLO CYCLING、冒頭にもちょろっと書いたように **12時間1800円** という料金設定も存在します。すなわち、30分ごとに乗り換える節約テクをしても**1800円**を超えるとその瞬間**損**になってしまいます。こんな苦行やって、更に損までするのは本当にバカらしいです。ですから、**今回はなんとでも1800円に収めたい気持ちがあります**。そのためにも、もう超過することは許されないのです。

もう二度と超過しないように、**頑張るぞ！！！！！**

```horizontal-images
![](/blog/11cb451e91ca9b96.jpg?w=1024&h=768&th=EwgKFYJeapaQbIiVl3mWaJzAmAuM&lat=35.47648&lng=139.60159&dir=124)
![](/blog/f08fad63bc67598f.jpg?w=1024&h=768&th=VAgKDYDZmYi9YneQeXipo47GkAFI&lat=35.47630&lng=139.60165&dir=76)
```

歩道橋を渡り、次のステーションに向かいます。

![](/blog/e848b134cbaacf7a.jpg?w=1024&h=768&th=VAgKDYJoaKigeHhgeXaGed1QwZ8G&lat=35.47642&lng=139.60217&dir=64)

```next-page
高速道路を越えて……
```

<!-- page break -->

## 7th Ride: ファミリーマート 三ツ沢上町駅前

![](/blog/c3dd65bc1b1a4fda.jpg?w=1024&h=768&th=UvgNDYJ8Z4iJiXdwiEl2ZXipQAMD&lat=35.47659&lng=139.60458&dir=18)

7回目のライドを始めましょう。

```use-component
component: startRental
times: 7th
start: 17:17
station: ファミリーマート 三ツ沢上町駅前
```

```use-component
component: timeLimit
start: 17:17
current: 17:17
```

実は今回は少しウキウキしています。

![](/blog/0ac277b5b093b400.jpg?w=1084&h=1530&th=ePgBBQCZg8BJean5dEloZYV_dSCr)

それは、**高速道路を横断する箇所がある**からです。自転車で高速道路の上を渡ります！


```use-component
component: timeLimit
start: 17:17
current: 17:21
```


![](/blog/992260cf5f1f5782.jpg?w=1024&h=768&th=DwgKBYC1pKevloiVeDl6hbz-dr9b&lat=35.47662&lng=139.60192&dir=187)

まずは歩道橋を渡ります。**ウワーッ！** 自転車なので歩道橋免除！と思いきや、自転車が渡れるタイプの歩道橋なので渡らなければいけません。面白いからね！！！！！！！！

![](/blog/e8535826b8371b62.jpg?w=1024&h=768&th=URgKBYIkVXiTeHhwqFmHekow9AmC&lat=35.47626&lng=139.60218&dir=221)

**面白すぎ！！！！** こんなに面白いものがあって良いのか……

```use-component
component: timeLimit
start: 17:17
current: 17:23
```

![](/blog/61d62b903326a7c9.jpg?w=1024&h=768&th=CwgGDYAoo2uwqohyaFmjuGeQggVJ&lat=35.47593&lng=139.60191&dir=170)

なんとか歩道橋を渡り切りました。**無駄に時間をロスした感は否めません**が、面白さのためなら仕方ない……それに今回は距離的にも短いですからね。

大通りではなく、写真右奥の細い道を進んでいきます。

![](/blog/4cd6bd1979aa3b80.jpg?w=1024&h=768&th=0AcGDYJNZHgElomyiUeJZ6WAMVsI&lat=35.47433&lng=139.60163&dir=212)

進みます。

```use-component
component: timeLimit
start: 17:17
current: 17:27
```

![](/blog/e2542a045045db7f.jpg?w=1024&h=768&th=BggGDYIJt1djinZyeXeJeW1jwHoG&lat=35.47393&lng=139.60127&dir=192)

![](/blog/a1595f6aee070ade.jpg?w=1024&h=768&th=khgKDYIbZWlnqIhwamh5hx9G8pI1&lat=35.47376&lng=139.60110&dir=150)

**高速道路を見下ろせる橋**に来ました。高速で車が移動しています。

![](/blog/cb5ba50de7a93586.jpg?w=1024&h=768&th=UggGHYJUloayh3hwh4eIZFVTkAMF&lat=35.47394&lng=139.60125&dir=278)

**面白い！！！！！！！**

```use-component
component: timeLimit
start: 17:17
current: 17:29
```

![](/blog/75019fb260d9233c.jpg?w=1024&h=768&th=TAgODYJlqoeQeoeGdoeHie6Asw1H&lat=35.47298&lng=139.60064&dir=185)

だいぶ暗くなってきました。(気温は伴っていませんが、) やはり冬ということもあり18時前にはすっかり暗くなってしまっています。

```use-component
component: timeLimit
start: 17:17
current: 17:31
```

![](/blog/ec3fa3030f2661b2.jpg?w=1024&h=768&th=RwgGFYIHd6hgq2eXWJh4diOGQHQI&lat=35.46895&lng=139.60032&dir=175)

森の中を進みそうな道が現れました。
こんな細い道にも関わらず、街灯が多めに設置してあって不思議な雰囲気がありました。
強い **"誘導"** を感じます。ゲームだったら奥に重要なアイテム置いてある

![](/blog/58d510e633f26925.jpg?w=1024&h=768&th=TDkKHYRRmZaAh3h6iZaIdQlTlxCT&lat=35.46891&lng=139.60029&dir=190)

"誘導" に導かれ、森の中を進みます。

![](/blog/dffd1b25bc9960b1.jpg?w=1024&h=768&th=TwgGBYB3klgkpVhwX4WrXUtgjVb5&lat=35.46618&lng=139.59950&dir=195)

ファンタジーな気分も束の間、また住宅地に放り出されました。

![](/blog/94c22a6d01a14266.jpg?w=1024&h=768&th=TQgKDYAQZ3uQjHSSd2p2l6BzMpwH&lat=35.46480&lng=139.59901&dir=171)

進みます。

```use-component
component: timeLimit
start: 17:17
current: 17:36
```

![](/blog/3636880cbecfd9d5.jpg?w=1024&h=768&th=E_gFDYBhp7iKmbifdEe2lWNgQTcG&lat=35.46247&lng=139.60191&dir=40)

このあたりは高台で、ちょっと横にそれると**激坂**が現れます。お〜こわこわ と避けながら進みます。
登山でいうところの縦走をしている感覚です (？)

```use-component
component: timeLimit
start: 17:17
current: 17:39
```

![](/blog/cc18e4fa9407e2d4.jpg?w=1024&h=768&th=VhgKDYJwRnZSeYWmeHdplvZ7pvpn&lat=35.45865&lng=139.60336&dir=275)

**八王子街道**に出ました。ここをまっすぐ進めば八王子に行けるらしいです。

ところで何も気にしていなかったのですが、そろそろ時間がまずいです。ここで現在地を確認してみましょう。

![](/blog/0fe698c4bb3bb106.jpg?w=1084&h=1530&th=ePgBDQCrocBJeKn6gztYRIhvljCq)

**おい！！！！！！！めちゃくちゃ遠回りしてる**

地図の案内を見ず、適当な雰囲気で進んでいるとこうなるので気をつけましょう。

流石に残り時間が怪しいので、本当に写真を撮らずに進みます。急げ、急げ……
最初のうちは<b>「ちょっとオーバーして罰金取られてもウケるかｗ」</b>みたいなカスの考えが頭の片隅にあった感は否めませんが、流石にもう余裕がなくなってきています。**もう安く早く帰りたい**

![](/blog/891097845168f18a.jpg?w=3061&h=1238&th=4QgOM4jrY2dflYdoop9J-4k)

**急ぎすぎて iPhone を道路に落下させ**、強化ガラスフィルムが欠けました。**おい！！！！！！！**
サンタさん治してくれ〜😭 急いでも良いことはないですし、**苦行をしても良いことはありません**。年末年始はおうちでゆっくりお過ごしください。

## 17:46 🚲 セブンイレブン 横浜星川駅南店

![](/blog/f99099061f76755b.jpg?w=1024&h=768&th=CQgGDYCqJVy-R1h0mFmDULmv2Pqc&lat=35.45718&lng=139.59548&dir=103)


```use-component
component: finishRental
times: 7th
start: 17:17
finish: 17:46
station: セブンイレブン 横浜星川駅南店
total-price: ???
```

慌てて道を間違えたり、慌ててiPhoneを割ったりした甲斐 (甲斐？) もあり、**なんとかギリギリ**30分以内の返却に成功しました。これで間に合ってなかったら iPhone の画面は無駄死にでした。良かった、良かった。**良くないが**

![](/blog/861d96c60b20f418.jpg?w=1024&h=768&th=TAgKDYBwh4hyeHdziqh5hJJBQAol&lat=35.45870&lng=139.59440&dir=9 "星川駅")

**星川駅**です。天の川のようなきらきらした地名で良いですね。この写真をツイッタに投稿したら、即座にVのオタクからいいねが飛んできて良かったです。

![](/blog/783710cccadc8279.jpg?w=1024&h=768&th=EQgGDYK_ilcWdZZxeLeoeOAxA7mC&lat=35.45593&lng=139.59805&dir=60)

進みます。奥にはクリスマスツリーがあり、クリスマスが近いんだなあ……という感じです。
クリスマス、いいですね！ウキウキします。実際の私がクリスマスに何をやっているかと言いますと、**この記事の執筆です**。許せん！

読者の大半はおそらく、聖夜に恋人とこの記事を読んでいることだろうと思います。カップルの方、いつも読んでくださりありがとうございます。

![](/blog/18cfafb17c78b9ea.jpg?w=1024&h=768&th=DwgGDYJgg4WJaohwe1mJZtZQUY9U&lat=35.45646&lng=139.59901&dir=137)

ところで今どこに向かっているかと言うと、次のステーションではなく………

## 18:00 🚶 イオン天王町ショッピングセンター

![](/blog/b86ff5d827dedee8.jpg?w=1024&h=768&th=DggKFYBwl4exdYh4l5h3eKCFBzxI&lat=35.45746&lng=139.59971&dir=329)

**イオン天王町ショッピングセンター**です。イオン巡り、4回目のお時間でございます。

これまでに下北沢、三軒茶屋、駒岡と巡り**全てで敗北**しています。記事の外でも橋本、多摩センター (foodium)、新百合ヶ丘、東麻布、稲城長沼 (イオンタウン, イオンフードスタイル, グルメシティ) で敗北しています。**10連敗**です。今度こそクリアファイルが欲しい……！

**今回こそ入手できるのでしょうか…………？**

<div style="height: 30vh"></div>

![](/blog/46739ffee8766389.jpg?w=4032&h=3024&th=FQgOFYJgp1eAh3d5l3eIeHB1BSQo&lat=35.45746&lng=139.59970&dir=324)

**今回もダメでした……**。11連敗です。

Sof' は売っていたのですが、やっぱりクリアファイルがありませんね〜〜〜

本当にクリアファイルはこの世に残っているのでしょうか？そもそも私の探している場所は正しいのでしょうか？
もしかしたら私は意味のないことをしているのかもしれません。つらくなってきました。

**次のイオンは金沢八景**です。**金沢八景のイオンは22時に閉まる**ので、なんとしてでも早く金沢八景に着く必要があります。

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">3</span> 時間 <span class="time-limit-counter">40</span> 分</div>

ここで場所を確認してみましょう。

![](/blog/a882b3fb31732252.jpg?w=1419&h=1846&th=uOcFHQZveU14d3hneWWYdz9M9-NT)

開始から**7時間20分**経過で 3/5 くらいは進んだでしょうか。
単純計算であと**3時間**かかる見込みです。
金沢八景のイオンが閉まるのは**3時間40分後**なのでタイムアタックの流れになってきました。
**今回ずっと時間と戦ってて精神的ストレスがすごい**

## 18:22 🚶 横浜銀行保土ヶ谷支店を目指す

![](/blog/5caa6001f20929ed.jpg?w=1024&h=768&th=UAgKDYKYd5eKanaAeWeIeldPkfUl&lat=35.45777&lng=139.60040&dir=128)

ということで次のステーション、**横浜銀行保土ヶ谷支店**に向かいます。
残り3時間で着くとしても、あと少なくとも3回、4回は自転車に乗らないといけないらしいです。**本当に嫌になってきた**

![](/blog/a1940649e2061f82.jpg?w=1024&h=768&th=WggKBYIKdYRljVeat3eIeP8pt6-U&lat=35.45657&lng=139.60270&dir=132)

**今ここの商店街で一番顔が死んでいる自信もあります。**
実は iPhone が割れたことに気づいたのはここだったので、余計顔が死にました。
どうしてこんなことをしているのか……

心なしか、商店街の横断幕にも「**しんでね**」と言われている気がして気分が落ち込んできます。すみません、これは冗談です。

![](/blog/eee254473283a11b.jpg?w=1024&h=768&th=VxgKFYL_WqeYq2STmHaHefl3uY-4&lat=35.45561&lng=139.60427&dir=221)

進みます。

![](/blog/b565c7247a873958.jpg?w=1132&h=1167&th=OQgCDwD7h3hmhpk3ipZ4lod9WAS4NnAJ)

そういえば載せていませんでしたが、こんな感じで移動します。そこそこ離れていて、**1.4km** 歩く必要があります。
今はイオンからまっすぐ進んでちょうど右折したくらいのところです。

## 18:33 🚶 天王町駅

![](/blog/4dc742ad4bbf8b26.jpg?w=1024&h=768&th=UvgNFYBoeHaAiXh4d0eHhomQ93x9&lat=35.45358&lng=139.60296&dir=194)

途中、まいばすけっと (イオン系列) を見つけたのでダメもとで入ったのですが、やはりクリアファイルはありませんでした。**対象店舗ではない**のでそれはそうなのですが、はい……

![](/blog/404bc060443fdced.jpg?w=1024&h=768&th=lhgKDYLQd5l0iYh3ioeHhpSIUKcJ&lat=35.45209&lng=139.60197&dir=206)

もっと進みます。虚無が続いています。

```horizontal-images
![](/blog/1f6e1dc7c76b3f61.jpg?w=1024&h=768&th=UAgKDYBYmnaAl4dHd2h3d7RAlXJQ&lat=35.45087&lng=139.60101&dir=208)
![](/blog/d51fae167ad33ebf.jpg?w=1024&h=768&th=SggGDYBVq9V4h4aAeoZ2eaBYAO11&lat=35.44997&lng=139.60026&dir=204)
![](/blog/c3aa779d0be4f3f4.jpg?w=1024&h=768&th=2AcKHYSQdHdwendLh3iGiaigpwl5&lat=35.44915&lng=139.59948&dir=199)
```

ひたすら足を前を進めるのみ、何も考えず歩いていました。

## 8th Ride: 横浜銀行保土ヶ谷支店

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">3</span> 時間 <span class="time-limit-counter">15</span> 分</div>

![](/blog/b637fff79cf08ac9.jpg?w=1024&h=768&th=FggKDYIfQpmBNZabV0hois5gmQh0&lat=35.44855&lng=139.59903&dir=249)

旧東海道沿いをひたすら歩いていたら、**横浜銀行保土ヶ谷支店**に到着しました。

いつものようにお支払いの手続きをして、8回目のライドを始めます。
流石に長めに歩いたので、自転車の移動速度が恋しくなってきました。**徒歩は遅い！！！！！！**

```use-component
component: startRental
times: 8th
start: 18:47
station: 横浜銀行保土ヶ谷支店
```

```use-component
component: timeLimit
start: 18:47
current: 18:47
```

![](/blog/55fb787065890d6a.jpg?w=1024&h=768&th=UQgKDYCQeGlPqHhma3emhF_J87tq&lat=35.44850&lng=139.59898&dir=212)

始めていきましょう。

![](/blog/593e23522770b11f.jpg?w=1179&h=1818&th=OAgCDQL6ioRmaEaatXiHWgaJi2Bp)

今回はこんな感じで行きますが、このときは<b>「残り10分になったら最寄りのステーションに返そう！」</b>という作戦だったので、目的地を決めず適当に走っています。**ステーションスカスカだけどそんな適当なプランで大丈夫なのか？**

```use-component
component: timeLimit
start: 18:47
current: 18:55
```

![](/blog/4a0e0beaf06dcc26.jpg?w=1024&h=768&th=TwgODYCId3dwhoiIiIiHhohwdSUG&lat=35.44024&lng=139.59611&dir=184)

またアップダウンの激しい地帯に来ました。心の底から「家から自分の自転車を持ってこなくて良かった……」と思いました。

```use-component
component: timeLimit
start: 18:47
current: 18:59
```

![](/blog/a47a27b7effbd044.jpg?w=1024&h=768&th=UAgWDYKIh3eAiIiJiIeHeLxQ93w4&lat=35.43687&lng=139.59867&dir=146)

引き続き走っています。先は長いです。

```use-component
component: timeLimit
start: 18:47
current: 19:07
```

![](/blog/6248ec9c78c20678.jpg?w=1024&h=768&th=UAgKDYJ4mHhgeXeEeHh4mIBQCUKW&lat=35.42900&lng=139.60521&dir=137)

さて、約束の「残り10分」になりました。返却するステーションを探しましょう。

![](/blog/9a1c6748cd40b35c.jpg?w=1179&h=1818&th=OAgCDQL6moVWeEZ5tIiHSgSbjmB6)

今はこの地図の真ん中あたりの川にいます。すぐ近くにステーションがあるので、一見ここに退避するのが安全に思えます。しかし、よく見るとこのステーションは **"孤立"** しています。ここに返却すると次のステーションまで **2km 近く**歩く羽目になります。これはやめたほうが良いです。

そういうわけで、東側にある **"双子" のステーションに行くのが最適解**だと思われます。

![](/blog/3e0b045e5dc4a163.jpg?w=1024&h=768&th=TggKDYJheGZ7mHegeHiJjFeYAIVG&lat=35.42633&lng=139.60032&dir=250)

結構時間が怪しいですが、間に合うことを祈って走ります。

```use-component
component: timeLimit
start: 18:47
current: 19:12
```

![](/blog/30a28ee4c95ac827.jpg?w=1024&h=768&th=lhgKBYJ4VIeUaoZwiGiGd7HGcGsI&lat=35.42387&lng=139.59878&dir=240)

右に曲がり、**踏切**を抜けて坂を下り、もう一度右に曲がるとステーションがあるはずです。
落ち着いて走れば間に合うはずです。

<div style="height: 200px"></div>

![](/blog/612a66f4f570aecb.jpg?w=1024&h=768&th=ExgKDYKvmneQinhweJeGdV6HoFAo&lat=35.42490&lng=139.59672&dir=331)

```centering-with-size-bold
2.5em
知ってた
```

**当然のように**踏切は閉まっています。知ってたよ！**知ってた！いつものことです！お前はいつもそうだ**

仕方ないのでステーションの場所を確認しながら待ちます。イメージトレーニングは大切ですからね。

```use-component
component: timeLimit
start: 18:47
current: 19:14
```

電車が2回通り過ぎるのを待ち、遮断機が上がったことを確認、踏切を渡ります。
予習したように冷静に、迷いなく、ステーションを目指します。

## 19:16 三春ビル

```use-component
component: timeLimit
start: 18:47
current: 19:16
```

![](/blog/cfa76fdb48dc92a4.jpg?w=1024&h=768&th=VggSDYKPeIeLd4d2eHd3dm9vcPan&lat=35.42638&lng=139.59597&dir=161)

なんとか時間内に辿り着きました、**三春ビル**です。ここで返却しましょう！

………

写真をよく見てください、<span style="font-size: 1.5em">**満車じゃないですか？** </span>

もしかして返却できない？ **返却できないなあ**、4度目の時間超過です。**悔しい！**

仕方ないので、ゆっくり双子のステーションに向かいましょう……。

![](/blog/dd9d767391d5c2cf.jpg?w=1179&h=1410&th=PAgCBgDFOLi6nzRGlstXZ8dZDIjGYGY "もう一方のステーションに移動する")

それにしてもだいぶ奥まったところにありますが、一体どこから入れるのでしょうか？
地図からは確認できないので、行って確認しましょう。

```use-component
component: timeLimit
start: 18:47
current: 19:18
```

![](/blog/246f6eaa0909cf22.jpg?w=1024&h=768&th=TwgKBYB0h4awiIiFiadniNDUAW02&lat=35.42641&lng=139.59579&dir=344)

まずはこの**めちゃくちゃな激坂**を登ります。電動自転車のパワーをもってしてもだいぶ怪しかったです。押して登るべきだと思います。

![](/blog/2b523974e1b29c61.jpg?w=1024&h=768&th=lAgGFYKv6paQmIl1iXaGVvl395tb&lat=35.42788&lng=139.59581&dir=273)

登ったあと、周辺をうろうろしたのですが、どうしてもステーションが見つかりません。

```use-component
component: timeLimit
start: 18:47
current: 19:21
```

あまりに見つからず、どうしようか悩み始めていたそのとき……

![](/blog/531b2528ed5b3582.jpg?w=1024&h=768&th=F_gNDYA3mohghnd1eVeaiVuf8Md4&lat=35.42677&lng=139.59568&dir=74)

ひっそりと佇む「自転車借りられます」の看板が……<br>
<span style="font-size: 1.5em">**分かるか！！！！！！！！！！！！！！**</span>

![](/blog/cc07a4ec45dd0cff.jpg?w=4032&h=3024&th=nAgKDYL0eXljmneMhYl3iF_j82mc&lat=35.42678&lng=139.59568&dir=24 "編集で明るくしていますが、実際は真っ暗です")

中に入ってみます。**本当にこんなところに駐輪場があるのか……？**

## 19:22 🚲 メゾンあすか

![](/blog/8ab3a258f584e42f.jpg?w=1024&h=768&th=CQgKDYIDeYebWJWFXKV3ag7Lisb-&lat=35.42689&lng=139.59578&dir=352)

<span style="font-size: 1.5em">うおおおお、**本当にあった！！！！！！**</span>

```use-component
component: finishRental
times: 8th
start: 18:47
finish: 19:22
station: メゾンあすか
total-price: ???
```

無事返却できました！改めて地図上で表すとここにありました。

![](/blog/537c0b3bf543bed2.jpg?w=1518&h=808&th=HAgGBID6WFWEmlfEVnaTsHIvFg)

**分かりにくすぎる……💚** 私有地すぎて探索に勇気がいりました。

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">2</span> 時間 <span class="time-limit-counter">35</span> 分</div>

さて、先ほどのステーションまで戻ってまた自転車を借りましょう……。

![](/blog/572c54b0cb48a436.jpg?w=1024&h=768&th=CwgODYIIqHl9lYd3mXWHeDhfXebz&lat=35.42629&lng=139.59551&dir=275 "MEATFLIX")

肉の自販機がありました。

## 9th Ride: 三春ビル

![](/blog/e0c6a4607992ed37.jpg?w=1024&h=768&th=lQgKDYJ-mXeAeXeFd0dnV0-T8fgs&lat=35.42638&lng=139.59600&dir=272)

戻ってきました。**三春ビル**です。それでは9回目のライドを始めましょう。

```use-component
component: startRental
times: 9th
start: 19:37
station: 三春ビル
```

```use-component
component: timeLimit
start: 19:37
current: 19:37
```

![](/blog/8d87abb151d5d148.jpg?w=1024&h=768&th=UggGFYSbeXi_hYZ3Z2WVd2l_uva5&lat=35.42609&lng=139.59574&dir=138)

先ほど来た道を戻ります。

![](/blog/a8a0737d195af18e.jpg?w=1399&h=2025&th=eQgCBQB5tPt5OFiWxHbLdKkBr1lA)

今回はこのルートで行きます。前回、「残り10分になったら最寄りのステーションに返そう！」とか言っていたのは**流石にバカすぎの作戦だった**ので、今回はきちんと目的地を決めます。距離も控えめで、無理ゲー感は少ないと思います。**毎回似たようなこと言ってないか？**

```use-component
component: timeLimit
start: 19:37
current: 19:39
```

![](/blog/95097e8bee9e4c52.jpg?w=1024&h=768&th=kRcKFYJ1aWiTaXhweYd4iYZu0PqZ&lat=35.42512&lng=139.59645&dir=147)

```centering-with-size-bold
2em
もういいよ
```

待ちます。

```use-component
component: timeLimit
start: 19:37
current: 19:43
```

![](/blog/9e99f053820466dc.jpg?w=1024&h=768&th=TAgKDYBHanhgeZaGiYdnh7eAMwgo&lat=35.42583&lng=139.59991&dir=121 "ぐねぐねロード")

```use-component
component: timeLimit
start: 19:37
current: 19:46
```


![](/blog/73045f1c017e21d3.jpg?w=1024&h=768&th=kwgKFYDsVmZ8eIawhUlaaN92po9z&lat=35.42218&lng=139.60070&dir=107 "なんか普通の路地bot")

```use-component
component: timeLimit
start: 19:37
current: 19:56
```

![](/blog/d76633ca710d1964.jpg?w=1024&h=768&th=1wgGFYDsW1dziYlAZ5lVaJFPOv9Q&lat=35.41221&lng=139.59710&dir=229)

進みます。**めちゃくちゃ飽きてきました。**

本当に金沢八景行かなきゃダメ？みたいな気持ちになっています。
これ誰が得するんですかね。**苦行とかいうのやめたほうが良いですよ**

ソロ徒歩なら音楽聴きながら進むみたいなテクもありかもしれませんが、自転車なので音楽を聴くわけにもいきません。
**ひたすら虚無を感じながら進みのみ**です。バカがよ〜〜〜

![](/blog/d5b3906b8841c0d5.jpg?w=1024&h=768&th=FfgFDYK_eLuLiZqxdlh7YvISACgy&lat=35.40943&lng=139.59610&dir=228)

進みます。

## 20:05 🚲 ヨークフーズ 上大岡店

```use-component
component: timeLimit
start: 19:37
current: 20:05
```

![](/blog/d9500039909450a8.jpg?w=1024&h=768&th=DwgKDYBuiHhgd4h1d_h6c0xQmBDE&lat=35.40448&lng=139.59687&dir=223)

目的地のヨークフーズに来ました。ここにステーションがあるようです。**探しましょう！**

……

………

…………

……………

………………

```use-component
component: timeLimit
start: 19:37
current: 20:07
```

![](/blog/5ef504b6b6de6d33.jpg?w=1591&h=905&th=GAgGBIBUdopgPGh6YF0FV0DE8Q "返却場所探索の軌跡")

```centering-with-size-bold
2em
ステーションが無い！！！！！！！！
```

![](/blog/c950693fd267b458.jpg?w=1179&h=1018&th=_PcBBoDkjEqSeouPZId5WYdQNkIAasY)

<p style="text-align: center; font-weight: bold; font-size: 1.5em; color: red"> 
HELLO CYCLING アプリに載ってる場所にもステーションが無い！！！！！！！
</p>

<br>
<p style="text-align: center; font-style: italic; font-weight: bold; font-size: 1.5em; margin: 200px 0"> 
俺はどこに返せばいいんだ〜〜〜〜〜〜〜！！！
</p>

![](/blog/1ea1c4513000cf54.jpg?w=2092&h=1016&th=GAgGA4BAwoOyveQD8Z2I-lc)

<p style="text-align: center; font-size: 1.5em"> 
正解は<b>ヨークフーズの<span style="color: red">外</span></b>のここでした。
</p>

![](/blog/de88c40bb1e4dea5.jpg?w=1024&h=768&th=SAgGDYJ9eGZDdZiAiliGaFpQxAZV&lat=35.40468&lng=139.59696&dir=215)


<p style="text-align: center; font-style: italic; font-weight: bold; font-size: 2em"> 
分かるか〜〜〜〜〜〜〜！！！
</p>


<p style="text-align: center; font-style: italic; font-weight: bold; font-size: 1.5em"> 
許せん！！！！！！！！！！！！！！！！！！！！！
</p>


```use-component
component: finishRental
times: 9th
start: 19:37
finish: 20:08
station: ヨークフーズ 上大岡店
total-price: ???
```

<p style="text-align: center; font-style: italic; font-weight: bold; font-size: 2.5em; color: red; line-height: 1.2"> 
<span style="display: inline-block">時間超過</span><span style="display: inline-block">完了！！！！！！！！！！！！！！</span>
</p>

もうお金とかどうでも良くなってきました！！！！！<span style="color: red">***レンタサイクル最高！！！！！！！！！***</span>

<br>

……

<br>

Apple Maps や Google Maps に**詳細な返却場所が載っている**ことが分かったので、次回からはそれらを確認しましょう。
**HELLO CYCLING の微妙すぎる地図は見ないほうが良いです。**

```next-page
ラストスパート
```

<!-- page break -->

## 20:10 🚶 海側か陸側か

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">1</span> 時間 <span class="time-limit-counter">50</span> 分</div>

ここから金沢八景までどのように進むかを考えます。

![](/blog/76d2550fa5956f85.jpg?w=1179&h=1747&th=NfgBDQKPl3qIlojIloeVeAnXZIA8 "返却可能ステーションで絞り込んだ地図")

陸側を通ると10km、海側を通るとおよそ12kmになるようです。
つまり、陸側を通れば残り 2〜3 回自転車に乗れば辿り着けて、海側だと **3〜4 回**乗る必要があるということになります。

もともと陸側を通る計画でしたが、陸側には一つ大きな落とし穴があります。それは、**ステーションの少なさ**です。"双子" のステーションがほぼ存在していないため、金沢動物園以外で時間切れになった場合、**長距離徒歩が確定**してしまいます。時間の残されていないこの状況において、**長距離徒歩は絶対に避けたい**です。

急がば回れとも言いますので、今回は計画を変更して少し遠回りになる**海側**を通っていきます。

これ以上のタイムロスがあると、**閉店までに金沢八景のイオンにつけるかがだいぶ怪しくなります**。
ルート選択の失敗は許されませんので、相当地図と睨めっこして決めました。12月10日現在、**2023年悩んだことランキング暫定1位**です。

![](/blog/79a130ad93dcdc40.jpg?w=1419&h=1846&th=uOcFHQZveU14Z3hneWaIdz9M9-NT)

残りはおよそ **1/4**、頑張りましょう！

## 20:30 🚶 次のステーションへ向かう

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">1</span> 時間 <span class="time-limit-counter">30</span> 分</div>

ルート決定に**20分**もかかったようです。**さっさと行け**、行きます。

![](/blog/970807365bb1e4d3.jpg?w=1024&h=768&th=SwgKDYBrZ4eAi3l1h7hods1w1QiT&lat=35.40391&lng=139.59622&dir=105)

たしかに失敗が許されないから悩んでいた面もありますが、**もう自転車に乗りたくないから悩んで先延ばしにしていた側面も大いにあります**。バカ

でも陸側を通れば、理論値で自転車あと2回というのはかなり魅力的でした。**もうレンタサイクルに乗りたくないので**。確実に乗る回数が1回増える海側を選ぶ判断を下すのは、今の自分にとってかなり大変なことでした。

![](/blog/7ce0dc8072720241.jpg?w=1024&h=768&th=TQgGDYKZdWhgdIp1ibeYh-hwkw1Z&lat=35.40206&lng=139.59634&dir=261)

**もう自転車乗りたくないよ〜〜〜** 借りる手続きも面倒だし、乗り始めたらすぐにルート決定して30分以内に返さないといけないし……と**ストレッサーが無限に存在**しています。「ストレスをすり減らしてまでレンタサイクル代をケチるのはネアンデルタール人のすることだ」とジョー・バイデンも言うと思います。

![](/blog/32305c00af5a2f45.jpg?w=1024&h=768&th=UAgGDYISp3dAinighVeahXJ2IHkI&lat=35.40143&lng=139.59533&dir=176)

そろそろステーションがあるはずです。

## 10th Ride: 江ノ電バス 横浜営業所

![](/blog/8c970d67e30efb38.jpg?w=1024&h=768&th=DAgGBYADnEluc22BdUt0VJhl0NkH&lat=35.40110&lng=139.59545&dir=220)

ステーションがありました。**10回目**のライドを始めましょう……**全然気が乗らねえ………**

```use-component
component: startRental
times: 10th
start: 20:43
station: 江ノ電バス 横浜営業所
```

```use-component
component: timeLimit
start: 20:43
current: 20:43
```

![](/blog/4adefaec411aed35.jpg?w=1923&h=1337&th=OQgCBYCPyMR1W4WckuZ2ZQyI12EM)

今回はこんなルートで**新杉田駅**の方へ向かいたいと思います。

新杉田駅には「新杉田駅東口」「新杉田駅第四自転車駐車場」の2つのステーションがあります。
今回はより近い<b>「新杉田駅東口」</b>に返却し、歩いて「新杉田駅第四自転車駐車場」から自転車を借りようと思います。

ここで**返却に失敗するとシャレにならない**ので、あらかじめ**返却予約**を入れておこうと思います。
返却予約は 30 分間有効で、その間は<b>「せっかく返しに来たのに満車じゃねえか！！！キーッ！！！！」</b>となる事故が起こらなくなります。

<b>「キーッ！！！！」</b>と私が怒る姿を見たかった皆様、申し訳ありません😅

```use-component
component: timeLimit
start: 20:43
current: 20:45
```

![](/blog/0b4e6166cc395809.jpg?w=1024&h=768&th=VAgGDYKAh3uJY5immkd2hqBlCHuV&lat=35.40026&lng=139.59556&dir=196)

<div style="writing-mode: vertical-rl; display: flex; flex-direction: column; justify-content: center; width: 100%; font-family: serif; font-weight: bold; font-size: 1.8em">

すこやか整骨院<br>
<span style="font-size: 1.5em">交通事故</span>

</div>

初っ端から不吉な張り紙が出てきました。骨破壊したくなすぎ！！！！

そしてその奥に見えるのは

![](/blog/1710b76cf982d2ec.jpg?w=1024&h=768&th=DwgGDYKrZlUKaoZBjJmKmsaAARmL&lat=35.40015&lng=139.59556&dir=224)

**横浜刑務所**です。

![](/blog/3c078f1f773f6443.jpg?w=1024&h=768&th=lBgKDYJ0iIdweHiKeYd6eYBdE_wl&lat=35.39291&lng=139.60028&dir=189)

ゴツめの歩道橋がありました。自転車も通れそうですが、面白いとか言ってる場合ではないのでスルーします。**本当に時間がない**

```use-component
component: timeLimit
start: 20:43
current: 20:54
```


![](/blog/cd663fb0c9c87c6c.jpg?w=1024&h=768&th=kRgODYKHeIiQeXhYeJh3d59h9WoY&lat=35.39486&lng=139.60965&dir=74)

進みます。

本当に書くことがなくなってきました。終盤特有の無口タイムはソロ自転車においても発生するようです。

## 21:00 🚲 新杉田駅

```use-component
component: timeLimit
start: 20:43
current: 21:00
```

**新杉田駅**に来ました。ここでひとつ問題が発生しました。

![](/blog/d9aefa8ce04b31a3.jpg?w=1668&h=2063&th=NwgCDgKUmzfAi-limoWUpnVnWkD5ZMs)

本来、私は図の上部<b>「新杉田駅東口」</b>というステーションに返却、歩いて下の<b>「新杉田駅第四自転車駐車場」</b>から自転車を借りる予定でした。
しかし「新杉田駅東口」をなかなか見つけられず、通り過ぎてしまいました。

ここはもう<b>「新杉田駅第四自転車駐車場」</b>に自転車を返却し、歩いて<b>「新杉田駅東口」</b>まで戻って自転車を借りた方が良いかもしれません。


![](/blog/1476184cfc61be76.png?w=1462&h=632&th=PPgFC4B8tqZvZ3dpeZP_5pY)

すなわち、この図のようになります。この方法だと**素早く自転車が返却できる**のでタイムアタックからすぐに解放されます。

![](/blog/2e25af5661f1fa30.jpg?w=1024&h=768&th=UwgKDYCTmXlnqYeQSZiIefSFMm9K&lat=35.38370&lng=139.62185&dir=127)

そういうわけで<b>「新杉田駅第四自転車駐車場」</b>で返却しようと思います。こちらの駐輪場には空きが十分あるようですので、「新杉田駅東口」の方でしていた返却予約を解除して向かいます。


<div style="height: 100px"></div>

**いや、本当にこれで良いのか？**

**新杉田駅東口に引き返して返却するパターン**についても考えてみましょう。

![](/blog/1b9411d65d8a169f.png?w=2132&h=1066&th=PPgBDIBqqad_eXmohVaJk__DyA)


**実は「新杉田駅東口」に引き返して返却した方が全体のタイムが短くなります。**

2つのステーション間を徒歩移動する時間はどちらのステーションに返却しても同じですが、引き返さない場合は今いる場所から第四駐輪場までの距離分、タイムロスが発生します。

また、金沢八景方面から若干離れている「新杉田駅東口」でレンタル開始すると、**2ステーション間分タイムロスすることになる**ため、その観点からも引き返して自転車を返却した方が良さそうです。

```use-component
component: timeLimit
start: 20:43
current: 21:05
```

![](/blog/1d6167ee7cdec070.jpg?w=1589&h=1956&th=N_gBDgC0iyjTiviReXamqJN2aSD1M3Y)

話がややこしくなってしまいましたが、とりあえず今は<b>「新杉田駅東口」に引き返して返却するパターン</b>を選択します。
自分にしては珍しく、残り時間もまだ残っているのでなんとかなるでしょう。

ここから一旦引き返し、**「新杉田駅東口」** に向かいます。

<div style="height: 100px"></div>

## 21:09 🚲 新杉田駅東口

```use-component
component: timeLimit
start: 20:43
current: 21:09
```

![](/blog/0eca4e9acd2cf4bb.jpg?w=1024&h=768&th=kRgGDYJfiIeXm4dzl1h6g3eAtQSV&lat=35.38631&lng=139.62010&dir=353)


```centering-with-size-bold
5em
満車
```

<div style="font-size: 1.8em; margin: 2em 0">

え！？！？！？！？**返却予約したのに！？！？！？**

</div>


> そういうわけで「新杉田駅第四自転車駐車場」で返却しようと思います。こちらの駐輪場には空きが十分あるようですので、**「新杉田駅東口」の方でしていた返却予約を解除して向かいます。**

<div style="font-size: 1.8em; font-weight: bold; margin: 2em 0">
返却予約解除してんじゃねえか！！！！！！！！！！！！！
マヌケか〜〜〜〜？？？？？
</div>

<div style="font-size: 1.5em; font-weight: bold; margin: 2em 0">
でもこの数分の間に取られることある〜〜〜〜〜〜？？？？？？？？？大人気ステーションすぎ！！！！！！！！！！！！！！！！！！！！！！！！
</div>

<div style="font-size: 1.5em; font-weight: bold; margin: 2em 0">
さっきの駐輪場の返却予約して爆速で戻ります！！！！！<br><span style="color: red">キーッ！！！！！！！</span>
</div>

```use-component
component: timeLimit
start: 20:43
current: 21:11
```

![](/blog/606e9bafad6832cb.jpg?w=1024&h=768&th=DggGDYAkVZeJmVbQdziIamzh8KYd&lat=35.38415&lng=139.62101&dir=151)

急ぎます、なんとか30分間以内には返却したいです。


## 21:12 🚲 新杉田駅第四自転車駐車場

![](/blog/9f369f48ea6fdda3.jpg?w=1024&h=768&th=VggOBYJ3d4dgeoiXh3l2iT96JVP2&lat=35.38387&lng=139.62233&dir=23)

```use-component
component: finishRental
times: 10th
start: 20:43
finish: 21:12
station: 新杉田駅第四自転車駐車場
total-price: ???
```

ハア、ハア、なんとか時間内に返却できました。**時間内にできただけ偉い**

今から**もう一度**新杉田駅東口に徒歩で戻り、またこの近くに自転車で戻ってきます。**バカらしすぎるだろ〜〜〜〜〜** レンタサイクルやめた方が良いです。

![](/blog/85eca913b7017db5.png?w=2088&h=1172&th=_fcBBIDL16V_hoeld3qahf_5ZQ)

つまり、こういうことが起こっています。**マヌケ**

## 21:13 🏃‍♀️ 新杉田駅東口まで戻る

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">47</span> 分</div>

カスのタイムロスにより、**22時までの金沢八景到着が絶望的**になっています。くみれいクリアファイル、入手困難…………🤓😭

![](/blog/6a47418dbc7afaa0.jpg?w=1024&h=768&th=UAgGBYA7qURdU3hwiFiJdkE_FPiW&lat=35.38353&lng=139.62201&dir=331)

歩く、というかむしろ**走る**しかないです。**急げ！！！！！！！！**

![](/blog/3ce859d2115ca14a.jpg?w=1024&h=768&th=UQgKBYD5xZZ8enmGhzd2UwTLChWr&lat=35.38520&lng=139.62063&dir=316)

はあ、はあ………

![](/blog/e65f7a9e5190fc7a.jpg?w=1024&h=768&th=TggKDYA8h4evlYeLl6iHeCyf-vLM&lat=35.38569&lng=139.62020&dir=308)

<strong style="font-size: 1.8em">
オオオオオオオオオオオオオオオ
</strong>

## 21:19 🏃‍♀️ 新杉田駅東口

<div class="time-limit">イオン金沢八景店閉店まで残り <span class="time-limit-counter">41</span> 分</div>

![](/blog/d4cc63ee05a49a5f.jpg?w=1024&h=768&th=FggSFYJgmGh0iHiGeGeIdvNYqxbA&lat=35.38621&lng=139.62004&dir=20)

なんとか**新杉田駅東口**まで着きました。

**これ22時までに間に合うわけなくないか！？！？** もう半分クリアファイル諦めモードです。

ここで[あずきバーさん](https://twitter.com/azukibar_D)から連絡が来ました。読んでみましょう。

![](/blog/bd99245dd22ce8e2.jpg?w=786&h=883&th=87cJDgqWlwqmh3qHd4yGineHDIpWC4Y)

<div style="margin: 100px 0">

> **ズル徒歩**やってるらしいので

</div>

<div style="font-size: 2em; font-weight: bold; text-align: center">
<span style="display: inline-block">ズル徒歩！？！？</span>！？！？！？！？！？！？！？！？！？！？！？！？！？
</div>

<div style="font-size: 3em; font-weight: bold; text-align: center; margin: 2em 0">
<span style="display: inline-block">ズル！？！？</span>！？！？！？！？！？！？！？！？！？！？！？！？！？
</div>

<div style="font-size: 2em; font-weight: bold; text-align: center; margin-bottom: 5em">
ちょっと！！！！！なら！！！！お前！！！やれよ！！！！！おい！！！！！！
</div>

> LINE PAY のあまりあげます

<div style="font-size: 5em; font-weight: bold; text-align: center">
😄😄😄
</div>

やはり、持つべきは優秀な自転車乗り継ぎ部後援会です。今度は**一緒に自転車乗り継ぎしましょう！**

---

さて、そろそろ出発します。
**ここから金沢八景までの道のり**を調べてみましょう。

![](/blog/9a2735e822f24118.jpg?w=1326&h=2027&th=N_gBFQLcg5R3CGZkW7Z0nHywwgwO)

こんな感じでしょうか。

<br>

…………

<br>

…………

<br>

![](/blog/9cc9afeca2cc1d96.jpg?w=319&h=320&th=dhgGDwKM0FSJlViomKhoV4aJaFB6AJcM)

<div style="font-size: 2em; font-weight: bold; text-align: center">
え！？！？！？！？！？！？！？
</div>

<div style="margin: 3em 0">

```link-embed
https://www.aeon.com/store/%E3%82%A4%E3%82%AA%E3%83%B3/%E3%82%A4%E3%82%AA%E3%83%B3%E9%87%91%E6%B2%A2%E3%82%B7%E3%83%BC%E3%82%B5%E3%82%A4%E3%83%89%E5%BA%97/
```

</div>

<div style="font-size: 3em; font-weight: bold; font-style: italic; text-align: center; font-family: serif; color: magenta">
UNEXPECTED AEON
</div>


<div style="margin: 3em 0">

> フロア基本営業時間<br>
> 1F食品 8:00〜23:00

</div>

<div style="display: grid; place-items: center; font-size: 1.3em">

<div class="time-limit">イオン<span style="color: magenta">金沢シーサイド店</span>閉店まで残り<span class="time-limit-counter">1</span> 時間 <span class="time-limit-counter">41</span> 分</div>

</div>

![](/blog/f15f2bb4cba10fda.jpg?w=1024&h=768&th=SwgGDYIGdoiRd3hhmcl1hzdwdwWX&lat=35.38635&lng=139.61996&dir=343)

<video src="https://media.trpfrog.net/blog/cf644e592dee56b2.mov" controls></video>


<br>


## 11th Ride: 新杉田駅東口

**盛り上がってきました！！！！** 11回目のライドを始めていきます………！！！！

![](/blog/c537137f3ee2f71f.jpg?w=1024&h=768&th=jggGFYJaqolhe3o7swidqYxg2Ah6&lat=35.38643&lng=139.62005&dir=143)

```use-component
component: startRental
times: 11th
start: 21:32
station: 新杉田駅東口
```

```use-component
component: timeLimit
start: 21:32
current: 21:36
```

![](/blog/b864d6ea57aa86bd.jpg?w=1024&h=768&th=UAgGDYISKZWre3Wwd1rDfdSlgOsI&lat=35.38421&lng=139.62109&dir=148)

またここを通ります。

```use-component
component: timeLimit
start: 21:32
current: 21:38
```

![](/blog/faf7cd1090e89d53.jpg?w=1024&h=768&th=SQgGBYAHVZhQy2ijSFaXfViAIwan&lat=35.38330&lng=139.62191&dir=151)

進みます。進みます。進みます。

![](/blog/8c477c0b66d32ccd.jpg?w=1257&h=955&th=OPgFDYCIl4jAeXiYZ5iGaBWPiEYM)

**勢い余って道を間違えました。** (？？？)

![](/blog/7d2cf22ec2e6cc7f.jpg?w=1024&h=768&th=UAgKDYKLiXWAeniEe8doh9ti0JoH&lat=35.38213&lng=139.62300&dir=214)

**戻ります。**

```use-component
component: timeLimit
start: 21:32
current: 21:44
```

```horizontal-images
![](/blog/5b4153df49fcf631.jpg?w=1024&h=768&th=UAgKDYJZmIdkiYiQd0Z4ebZzEN8I&lat=35.38093&lng=139.62301&dir=75)
![](/blog/120d6b5e91e5a1bb.jpg?w=1024&h=768&th=UQgODYBGh4iQind5aHd2ho978pur&lat=35.38190&lng=139.62599&dir=69)
```

進みます。

## 21:48 🚲 湾岸道路

```use-component
component: timeLimit
start: 21:32
current: 21:48
```

![](/blog/88c4d20f54f59c83.jpg?w=1024&h=768&th=TggKDYJLaKiqeoaAand4ea6g8z8b&lat=35.38169&lng=139.62735&dir=94)

道に間違えたせいで時間内に返却できる気がしなくなってきましたが、なんとここからは**自転車専用道路**が出てきます。**アツい！！！！🔥🔥🔥** 

なんとかこれでさっきの道間違いを取り戻していきたいところです。

![](/blog/43187012bc4f4c3a.jpg?w=1264&h=1906&th=ePgBBQL2x4mWhpWZdXx3dh-ECJep)

3.8km を残り14分で走る、いや〜……**厳しくないか？**

まあ、もう時間ないので「30分以内に返却！」とか**気にせず**走ります。いや、時間ないからこそ気にするのか？

```use-component
component: timeLimit
start: 21:32
current: 21:50
```

![](/blog/8ef8c8c4ed7f26b0.jpg?w=1024&h=768&th=TggGBYAGnoiFWJlVeImYhgGDkY4H&lat=35.38015&lng=139.63328&dir=93 "南部市場駅")

進みます。

![](/blog/3b0851e0351a1c5f.jpg?w=1024&h=768&th=lxgKFYJZhYagWHd9d6h3h5aAazn4&lat=35.37762&lng=139.64132&dir=147)

**横断歩道がありません！**

つまり……

![](/blog/fa9085d5ad6de7c4.jpg?w=1024&h=768&th=kRgGDYIch4l1d5gwmXeIZzWAhQZ4&lat=35.37785&lng=139.64117&dir=123)

**歩道橋があります😭**

自転車 + 歩道橋、最悪の組み合わせすぎる、**もう出てこないでくれ……**

![](/blog/4c4a92cdf99206bf.jpg?w=1024&h=768&th=0BgKDYJ4h3dweHebh2iHeJR5P2r3&lat=35.37786&lng=139.64115&dir=45 "良さめ工業 かと思ったら ヲサメ だった")

```use-component
component: timeLimit
start: 21:32
current: 21:56
```

![](/blog/e1edbacfa8dc9c46.jpg?w=1024&h=768&th=FfgNFYLfd4dhd4hnh4eIiOmg-mpm&lat=35.37715&lng=139.64161&dir=132 "鳥浜駅 (三井アウトレットパーク 横浜ベイサイド前)")

```use-component
component: timeLimit
start: 21:32
current: 21:58
```

![](/blog/0a1fe971b7bdbbba.jpg?w=1024&h=768&th=jwgGDYAJeYjKWKrGfJZpdGFmcAB3&lat=35.37213&lng=139.64260&dir=180 "並木北駅⁉️")

```use-component
component: timeLimit
start: 21:32
current: 22:01
```

![](/blog/f4ba343490b43382.jpg?w=1024&h=768&th=UAgGDYJ-zmeUVodwiGenW7y98M08&lat=35.36625&lng=139.64263&dir=174 "並木中央駅")

はい、絶対間に合わん、絶対間に合いませんね。

自転車専用道路、走りやすいですが虚無がすごいです。
[中央環状線一周徒歩会](/blog/c2walker) の荒川を思い出します。**いいえ、自転車に乗ってる分圧倒的にこっちの方がマシ！！！！！自転車最高！！！！！！**

## 22:06 🚲 幸浦駅
  
```use-component
component: timeLimit
start: 21:32
current: 22:06
```

![](/blog/b55958fe53f03e4f.jpg?w=1024&h=768&th=jwgGDYBPt3pwaXdmiMiKlrjH8Acc&lat=35.35836&lng=139.64355&dir=180)

**幸浦駅**にやってきました。
このままだと45分もオーバーして、**もう更に100円取られるのではないか**とヒヤヒヤしております。

どこで返却できるのかが謎だなあと、地図を見てみると……

![](/blog/4a5e98a00f21eb05.jpg?w=1024&h=768&th=ihgKDYIFmYd2h4iEeoaIdwV3WHCn&lat=35.35789&lng=139.64344&dir=359)

**どうやら上に運ぶのが正解なようです。** 苦しい！

![](/blog/5c89a006f320544f.jpg?w=1024&h=768&th=UwgKDYB4lndgiohxh2l4iMByAk42&lat=35.35802&lng=139.64378&dir=359)

キレながら押していると防犯登録のシールが目に入りました。
この自転車も**調布**からやってきたようです。お前も調布から来たんだな……

謎の親近感を覚えました。

<small>(初見の方向け: 私は調布の大学に通っています)</small>

```use-component
component: timeLimit
start: 21:32
current: 22:08
```

![](/blog/4ef79eef6837b827.jpg?w=1024&h=768&th=jQgKDYAIl3l0eHh1eXeIeQh3hyBY&lat=35.35816&lng=139.64331&dir=267)

急いでステーションに向かいます。**嘘です、もうどうせ30分をオーバーしているので呑気にブログ用の写真を撮っております。**

## 22:09 🚲 幸浦駅⻄口

![](/blog/9b47bcf19dc9a244.jpg?w=1024&h=768&th=jQgKDYB1d4iAiHeGd2iHeL4W8C5E&lat=35.35881&lng=139.64274&dir=135)

```use-component
component: finishRental
times: 11th
start: 21:32
finish: 22:09
station: 幸浦駅⻄口
total-price: ???
```

返却できました。まあ、もう時間オーバーは慣れっこといった感じです。**慣れるな**

そんなことよりも早くイオンに向かいましょう！


<div class="time-limit">イオン金沢シーサイド店閉店まで残り <span class="time-limit-counter">50</span> 分</div>

![](/blog/a081291ffa36459b.jpg?w=1024&h=768&th=lggKDYIFVoiBd4ewecd5aYaFMDkH&lat=35.35953&lng=139.64283&dir=8)

急ぎます。

![](/blog/18f0626b3beca756.jpg?w=1024&h=768&th=UAgWDYJ3iHiAiIiKd5d3h8aAaAqJ&lat=35.36057&lng=139.64277&dir=359)

**ウオオオオオ**

関係ないですけど、この写真の真ん中らへん、フクロウが飛んでいるように見えませんか？
なんか見えて怖くなっています。

![](/blog/db389fee7c1c71ef.jpg?w=1024&h=768&th=0CgKLYRHVoegZ4eEd8d4iHuAyQe5&lat=35.36119&lng=139.64273&dir=309)

<div style="font-size: 1.5em; font-weight: bold; margin: 2em 0">
イオンだ〜〜〜〜！！！！！
</div>

![](/blog/9a9b4e0d2731c006.jpg?w=1024&h=768&th=VDkSTYp3eHiAiHeHiJh3h3eAeAeI&lat=35.36118&lng=139.64192&dir=327)

<div style="font-size: 1.5em; font-weight: bold; margin: 2em 0">
オオオオオオオオオオ
</div>

## 22:15 🏃‍♀️ イオン金沢シーサイド店

![](/blog/190373680cbf5274.jpg?w=1024&h=768&th=0fcJDYJJRIeQWZlWmneIeMJPVveI&lat=35.36169&lng=139.64166&dir=308)

**最終決戦**です。ここにクリアファイルがなければ、私がクリアファイルを入手する機会はもうないでしょう。

ここまでで、下北沢、三軒茶屋、駒岡、星川と、4つのイオン系列店で負けてきました。
なんとか、なんとか、在庫があって欲しい一心でここまできました。**頼む、あってくれ……！！！！**

最後のイオン巡りの結果は………！？

<div style="margin: 40vh"></div>

![](/blog/a41f93ce3173a097.jpg?w=4032&h=3024&th=VQgKDYBvMVuLd4ZRp4mGaX9885lH&lat=35.36213&lng=139.64163&dir=277)

<div style="margin: 150px"></div>

![](/blog/e31ed4443cd31f99.jpg?w=1024&h=768&th=YxgOHYSfm3eJhndpeEinZ6hwhAd3&lat=35.36217&lng=139.64125&dir=4)


<div style="font-size: 3em; font-weight: bold; text-align: center; margin: 2em 0">
<span style="display: inline-block">遂に見つかりました！！！</span>！！！！！！！！！！！！！！！
</div>

**ありがとう😭😭😭😭😭😭😭😭😭**

![](/blog/66be21a6162ae603.jpg?w=4032&h=3024&th=ZQgKBYA3VTjIh4eoich5cFehzwUX&lat=35.36224&lng=139.64108&dir=79)

しかも Sof' を**4つ**も買ったので、**クリアファイル2枚**です。
ドライアイスを多めに下さった店員の方に感謝です😭😭😭

溶けないように**保冷バッグも買って**最強になっています。

```conversation
私: たぶんあと家帰るまで**2時間**はかかると思うんですけど、溶かさずに持ち帰れると思いますか？
店員さん: いや〜わからないね〜、ドライアイスはいっぱいあげるけど……
私: 保冷バッグは買おうと思ってるんですよね
店員さん: あ〜なら大丈夫だと思いますよ！あ、でも売ってたかな……<br>
**ねえ！〇〇くん！保冷バッグってどこ売ってたっけ？**
店員さん2: え〜、わからないな〜、**僕探してきます！**
店員さん: **私も探してきますね！**
私: あっえっいやっあっ……
私: <span style="opacity: 0.5">(今更売り場は知ってるなんて言えねえ……)</span>
```

ご迷惑をおかけました🙇🙇🙇 

親切な店員の皆様で良かったです。ありがとうございました。

<small>(ちなみに保冷バッグはアイス売り場に置いてある)</small>

今回はもうダメだと思ってたので、本当に見つかって良かったです。
自転車乗り継ぎの苦労が報われました。**レンタサイクル最高！！！！** もう自転車しか乗りません！！！！

## 22:30 🚶 長浜公園を目指す

今回の目標の一つである「くみれいクリアファイルの入手」はなんとか達成できました。良かったです。さて、ここからは最終目標「レンタサイクルで金沢八景に行く」を達成しにいきます。

ここで金沢八景発の**終電**を確認しましょう。

<div style="font-size: 1.5em">

> 京急 金沢八景駅発 **23:20**

</div>

**23時20分！？！？！？**

<div style="display: grid; place-items: center; font-size: 1.5em">

<div class="time-limit">終電まで残り <span class="time-limit-counter">50</span> 分</div>

</div>

終電を逃すと野宿が確定となり、次の日の予定が怪しくなってきます。**そんなギリギリのスケジュールで変なチャレンジするな**

![](/blog/400c7a66f63aa566.jpg?w=1938&h=1084&th=d_gFDIKBeJe_Zoh5iIZrMAXEOg)

というわけで次のステーション、「長浜公園」まで徒歩で向かいます。
**650m** の短いコースなので急いでいきましょう！

<div class="time-limit">終電まで残り <span class="time-limit-counter">48</span> 分</div>

![](/blog/e7e889ff518b596d.jpg?w=1024&h=768&th=jSgOFYRoiIh1iIiAeJd3eq5g9ApG&lat=35.36145&lng=139.64163&dir=161)

急いでいるのに赤信号が私を邪魔します。いつものこと、いつものこと……

![](/blog/7ceba96124b6c6bc.jpg?w=1024&h=768&th=TggKDYCHh3d2aHeAdmiIq4twwyH5&lat=35.36089&lng=139.64169&dir=172)

めっちゃ急ぎます。

<div class="time-limit">終電まで残り <span class="time-limit-counter">45</span> 分</div>

![](/blog/5b2cf0e42a90d0fe.jpg?w=1024&h=768&th=CggGBYACW3iSeGqSeniXiZCBqdCT&lat=35.36016&lng=139.64027&dir=313)

歩道橋がありました。**面白いので渡りましょう！**


```horizontal-images
![](/blog/e254f0c6afe185a2.jpg?w=1024&h=768&th=SwgKDYIIlnZDmYiYeWaHdqCMF_56&lat=35.36022&lng=139.64022&dir=5)
![](/blog/a8ae59b5ccff22cf.jpg?w=1024&h=768&th=iygOLYZWh4iQiXh6d3d3eGWAWQaZ&lat=35.36027&lng=139.64016&dir=183)
```

**ルンルン♪**

ところで今ここはどこでしょう？長浜公園までの道のりを確認します。

<div style="height: 150px"></div>

![](/blog/a7881907952f92ca.jpg?w=1839&h=1070&th=dvgFDIRweIWeZpecZlhtFyD1WQ)


<div style="font-size: 2.5em; font-weight: bold; text-align: center; margin: 1em 0">
道間違えてる……
</div>

バカ！**間違えてる場合じゃないでしょ！！！！！！**

めちゃくちゃ道間違えてるのに歩道橋でルンルンしてたのバカすぎる、**急ぎます！！！！！**

<div class="time-limit">終電まで残り <span class="time-limit-counter">43</span> 分</div>

![](/blog/cdc530e3ff065f40.jpg?w=1024&h=768&th=kBgKFYQyhoigh4eCeZeGh3dQmgWn&lat=35.35983&lng=139.64009&dir=233)

ウオーーーーーーーーーーー！！！！！

<div class="time-limit">終電まで残り <span class="time-limit-counter">41</span> 分</div>

![](/blog/45a1a7145efcfa52.jpg?w=1024&h=768&th=UxgKFYJTeHaQl3emaIiFdUhgkxBk&lat=35.36017&lng=139.63881&dir=353)

**ダッシュ！ダッシュ！ダッシュ！ダッシュ！**

<div class="time-limit">終電まで残り <span class="time-limit-counter">39</span> 分</div>

![](/blog/b8afa07b69cfbe9a.jpg?w=1024&h=768&th=kAgKJYJkd4iQeIh1iKd4hniAdgma&lat=35.36166&lng=139.63738&dir=280)

***大人はダメ！大人はダメ！大人はダメ！大人はダメ！***

<div class="time-limit">終電まで残り <span class="time-limit-counter">37</span> 分</div>

![](/blog/3057bbbd58f35291.jpg?w=1024&h=768&th=UAgKFYBQiHiQl3iRWaeGh2eQVAN1&lat=35.36221&lng=139.63577&dir=317)

<span style="font-size: 1.5em">***急げ急げ急げ！！！！！！***</span>

## 12th Ride: ⻑浜公園

<div class="time-limit">終電まで残り <span class="time-limit-counter">36</span> 分</div>

![](/blog/4b381e271d8fad65.jpg?w=1024&h=768&th=SwgGDYAVdWidhneAiSeGc_NskPhW&lat=35.36273&lng=139.63543&dir=310)

ここまでの11 (+1) 回のライドで培った経験を活かして、爆速レンタルを試みます。
**HELLO CYCLING 早くロードしろ！！！！！！！！！**

```use-component
component: startRental
times: 12th
start: 22:45
station: ⻑浜公園
```

<div class="time-limit">終電まで残り <span class="time-limit-counter">35</span> 分／残り 5.5 km</div>

![](/blog/263727c5473eab99.jpg?w=1024&h=768&th=UggKDYAEW4jAeXiDSHl0dySwiAea&lat=35.36273&lng=139.63540&dir=163)

**行くぞ！行くぞ！！！！！**

もはや30分以内の返却なんかよりも、終電に間に合う方が優先度高いです。**終電に間に合えば30分も間に合う！！！！**

もうブログなんてクソどうでもよくて、**立ち止まって写真を撮る時間なんてありません！**
次に写真を撮るのは赤信号に捕まったときになるでしょう。

<div class="time-limit">終電まで残り <span class="time-limit-counter">29</span> 分／残り 4.0 km</div>

![](/blog/de5a798569d8a531.jpg?w=1024&h=768&th=TggKFYJqiYhwiHd0d4d3imhg5gJT&lat=35.35401&lng=139.64297&dir=70)

すみません、**ちょっとおしゃれなトイレがあったので写真を撮ってしまいました**。

<div class="time-limit">終電まで残り <span class="time-limit-counter">23</span> 分／残り 2.6 km</div>

![](/blog/66d83a7c3475cf9a.jpg?w=1024&h=768&th=DfgJBYJVd4eghndnaYiJdyNRAFZW&lat=35.34377&lng=139.63781&dir=243)

焼肉きんぐがありました。そういえば新横浜駅からずっと胃にものを入れていないことに気づきました。とはいえ、**ご飯なんて食べていたら終電が消えます**。

そもそもなぜ金沢八景に行くのかというと、**ぼっち・ざ・ろっく！の聖地巡礼がしたかったから**です。聖地巡礼の時間は最低限確保したいです。そのためなら空腹も我慢できる……！！！！

しかし、今から行って巡礼している時間は本当にあるのでしょうか？ **聖地巡礼の時間がなかったら、本当になんのために来たのか分からなくなってしまう**

<div class="time-limit">
終電まで残り <span class="time-limit-counter">19</span> 分／残り 1.7 km
</div>

![](/blog/390fdbdc7f1de807.jpg?w=1024&h=768&th=EAgSDYB2d3iQiHhmiKd4eIxh8CtJ&lat=35.33900&lng=139.63282&dir=330)

ここの信号が本当に長くて、ずっと待たされました。
**青になったらすぐにでも行きたい**という気持ちでいっぱいでした。

しかし、ここはかなり治安が悪く、こっちの信号が青になっても**10秒くらいは車が平気で突っ込んできていて**カスでした。青になったからと慌てて飛び出していたら、今ごろぺらぺらの和紙になっていることでしょう。

<div class="time-limit">
終電まで残り <span class="time-limit-counter">16</span> 分／残り 1.5 km
</div>

![](/blog/2cf2d5d18da3bb22.jpg?w=1024&h=768&th=TvgJBYIjhYhgq2imZ3aHh_kYBMql&lat=35.33826&lng=139.62974&dir=212)

少しでも急ぐため、Apple マップの言うことを聞いて細い道をくねくねと通って行きます。
本当は**こんな道を通ったら迷うリスクが大きい**ので避けたいですが、そんなことも言ってられません。

マップを頻繁に見て、道を暗記、**右！左！左！右！左！** と道を突き進んでいきます。**左右盲トロッコアドベンチャー**

ひやひやしながら狭い道を進み続けると……

## 23:08 🚲 琵琶島神社

<div class="time-limit">
終電まで残り <span class="time-limit-counter">12</span> 分／駐輪場まで残り 200 m
</div>

![](/blog/eae898b2eb23c82f.jpg?w=1024&h=768&th=jwgKDYIMloeZeHiFeHd4d41w1giG&lat=35.33206&lng=139.62216&dir=102)

**琵琶島神社**に着きました。**ここだ〜〜〜〜〜！！！！！！！**

ここはぼっちちゃんがきくりさんと遭遇するところですね。**感動すぎる……**

ここまであまりに**虚無な道**ばかり通り、**理不尽な目**に遭い続けてきたので感動で涙が出そうです。**感動で涙が出るってこういうことなんだ…………**(？)

![](/blog/8f0de23a695dc813.jpg?w=1024&h=768&th=jggGDYJynFzgNXsoczddaaJGIGoF&lat=35.33206&lng=139.62216&dir=138 "本編では出てこなかったと思うけど奥の方")

感動も束の間、終電までのリミットが迫っています。**急ぎます！！！！！！**

## 23:10 🚲 「ステージみたいなベンチ」

<div class="time-limit">
終電まで残り <span class="time-limit-counter">10</span> 分／駐輪場まで残り 100 m
</div>

![](/blog/71f15c37e70413c2.jpg?w=1024&h=768&th=UQgKDYJwd3lgioh3iMdYeGNgdwdq&lat=35.33028&lng=139.62307&dir=69)

うおおお、ここは2人が**路上ライブ**をやっていたところです。アツい！！！！！！！

本当にここでやってたんだ………！！！！

![](/blog/94cff627a89ae051.jpg?w=1024&h=768&th=TvgJDYCoiomQiYiIeIeHePei9nV3&lat=35.33206&lng=139.62216&dir=225)

こっちは虹喜多自販機です。**あっつ〜〜〜！！もうすっかり夏だね〜〜〜！！！！ですね〜〜！！！**

![](/blog/3ed1f6bfc081df2e.jpg?w=1024&h=768&th=kPgFDYA0j4VimVcUhWWJnGFAtwlP&lat=35.33029&lng=139.62309&dir=319 "こっちはぼっちちゃんの通学路")

各聖地を**1分以内で巡礼**するバチ当たりな巡り方をしております。<br>
仕方ないだろ！！！！終電が近いんだから！！！！

**急いでステーションに向かいます。**


## 23:11 🚲 金沢八景駅第四自転車駐車場


<div class="time-limit">
終電まで残り <span class="time-limit-counter">9</span> 分
</div>

![](/blog/016f10e775021186.jpg?w=1024&h=768&th=SQgGDYBrWJZwh4hxiZlndqWglIsJ&lat=35.33105&lng=139.62216&dir=70)

```use-component
component: finishRental
times: 12th
start: 22:45
finish: 23:11
station: 金沢八景駅第四自転車駐車場
total-price: ???
```


<div style="font-size: 2.5em; font-weight: bold">
返却完了！！！！！！！！！！！！！！
</div>

なんとか、なんとか**下北沢から金沢八景まで**レンタサイクルで行くことができました。**嬉しい！！！！！！！！！！！！！！！！！**

久しぶりにこんな達成感を感じています、**本当に苦しかった！！！！！！！！！！！！！！！もう二度とやらねえ！！！！！！！！！！！！！**

![](/blog/7e4ac2dd4d6ee120.jpg?w=1024&h=768&th=UvgNDYJkiHeLd4eQiHeHeIeAgNsI&lat=35.33094&lng=139.62233&dir=100)

もうここでずっと海を見ていたいくらいの気分ですが、そんなわけにもいきません。

終電に乗り込みに行きます。

<div class="time-limit">
終電まで残り <span class="time-limit-counter">8</span> 分
</div>

![](/blog/5b85d60741ab494d.jpg?w=1024&h=768&th=VAgODYKld3iAeHd0Z4h4iKWHkKkH&lat=35.33169&lng=139.62170&dir=275)

目の前にあるのが、**金沢八景駅**です。早く信号変わってくれ！！！！

まだまだ時間に余裕があるように思えますが、初めて行く駅なのでどんなトラップが待ち構えているか分かりません。実際今回私は<b>「これぐらい余裕だろ！」「ｸﾞｴｰ 罰金100円」を無限回やった</b>ので、最後くらいはきちんと余裕を持って行きたいです。

<div class="time-limit">
終電まで残り <span class="time-limit-counter">7</span> 分
</div>

![](/blog/8482861ff80e2dfb.jpg?w=4032&h=3024&th=XQgKDYBGdmhwhpmFiKh2ZEixkAU6&lat=35.33176&lng=139.62088&dir=91)

**ウオオオ 行け行け行け行け**

## 23:15 🚶 金沢八景駅

<div class="time-limit">
終電まで残り <span class="time-limit-counter">5</span> 分
</div>

![](/blog/aa2e3439798e6568.jpg?w=1024&h=768&th=GQgGDYBcL1qdVmljZ3mXj6aGbyz4&lat=35.33125&lng=139.62039&dir=159)

**なんとか！！！！終電に！！！！間に合いました！！！！**

5分前行動過激派もニッコリです。本当に TrpFrog さん、お疲れ様でした……。**大変だった……**

それでは、本日はこちらで失礼します。


## 終わりに

今日は**レンタサイクルを乗り継いで下北沢から金沢八景まで行き**、ついでにイオン巡りをしてくみれいクリアファイルを入手してきたという記事でした。

やってる側はかなり大変なのに、記事にするとイマイチ味がしなくて**もう二度とやるか**となっています。もうレンタサイクル乗らん

24日間カレンダーを埋めてくださった皆様も本当にありがとうございました！
また**来年もぜひ苦しんでいきましょう！** それでは良いお年を〜

## TOTAL RESULT

`````ignore-read-count

<div style="overflow-x: scroll; white-space: nowrap; margin: 1em 0">

| 回数 | 開始ステーション | 返却ステーション | 開始時刻 | 終了時刻 | 利用時間 | 金額 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | さいとうビル (三軒茶屋付近) | 駒沢オリンピック公園きりんさんパーキング | 12:13 | 12:41 | 28分 | 130円 |
| 2 | 駒沢オリンピック公園サービスセンター駐輪場 | ファミリーマート 世田谷玉堤店 | 12:54 | 13:30 | 36分 | 230円 |
| 3 | ローソン 世田谷玉堤一丁目店 | セブンイレブン 川崎市ノ坪⻄店 | 13:46 | 14:18 | 32分 | 230円 |
| 4 | 川崎市中原平和公園1 | ローソン 横浜樽町三丁目店 | 14:35 | 15:03 | 28分 | 130円 |
| 5 | 綱島温泉 湯けむりの庄 | ファミリーマート 新横浜三丁目店 | 15:19 | 15:47 | 28分 | 130円 |
| 6 | ファミリーマート 港北篠原町店 | 三ツ沢上町駅自転車駐車場 | 16:30 | 17:05 | 35分 | 230円 |
| 7 | 三ツ沢上町駅自転車駐車場 | セブンイレブン 横浜星川駅南店 | 17:17 | 17:46 | 29分 | 130円 |
| 8 | 横浜銀行保土ヶ谷支店 | メゾンあすか | 18:47 | 19:22 | 35分 | 230円 |
| 9 | 三春ビル | ヨークフーズ 上大岡店 | 19:37 | 20:08 | 31分 | 230円 |
| 10 | 江ノ電バス 横浜営業所 | 新杉田駅第四自転車駐車場 | 20:43 | 21:12 | 29分 | 130円 |
| 11 | 新杉田駅東口 | 幸浦駅⻄口 | 21:32 | 22:09 | 37分 | 230円 |
| 12 | ⻑浜公園 | 金沢八景駅第四自転車駐車場 | 22:45 | 23:11 | 26分 | 130円 |

</div>


```result-box
乗車回数: 12回
超過回数: 6回
乗車時間: 6時間 14分
合計金額: 2160円
```

<br>
<br>


> HELLO CYCLING、冒頭にもちょろっと書いたように **12時間1800円** という料金設定も存在します。すなわち、30分ごとに乗り換える節約テクをしても**1800円**を超えるとその瞬間**損**になってしまいます。こんな苦行やって、更に損までするのは本当にバカらしいです。ですから、**今回はなんとでも1800円に収めたい気持ちがあります**。そのためにも、もう超過することは許されないのです。

<br>

> <span style="font-size: 1.3em"> 合計金額 **2160円** </span>

<div style="text-align: center; font-size: 1.8em; margin: 5em 0">

***レンタサイクルは乗り継がず、12時間パックで乗ろう！***

</div>

`````
