---
title: 徒歩記事にミニマップを実装したので、スクロールで大宮まで歩けるようになった
date: '2026-12-12'
tags: 技術, 徒歩
description: 写真と写真の間に長文を書いている間、地図上の僕はどこにいれば良いのでしょうか。つまみネットのミニマップの実装の話です。
thumbnail: https://media.trpfrog.net/blog/1ce85d8864988c20.jpg
---

こんにちは、つまみです。突然ですが、これは**窓割れボロボロ酒自販機**です。

![窓が割れた酒の自動販売機](/blog/1ce85d8864988c20.jpg?w=1024&h=768&th=YPgFDYL2mqw7Wllht2aEVfKCdy9I "窓割れボロボロ酒自販機")

**どこだよ**

[調布から大宮まで歩いた記事](/blog/omiya-walk)の 2 ページ目に出てくるのですが、調布と大宮の間であることしかわかりません。範囲が広すぎる。

ということで、[もう一度、今度は地図付きでご覧ください。](/blog/omiya-walk/2#photo-1ce85d8864988c20.jpg) スマホの方は右下の地図のマークを押してください。

ちょっと上にスクロールすると行き止まりに戻ります。下にスクロールするとまた酒自販機に着きます。**行き止まりと酒自販機を何往復でもできます。** 何？

<!-- 追記候補：ミニマップが欲しくなったきっかけ、最初に自分の記事で動かしたときの感想 -->

<!-- window break -->

## 徒歩記事にミニマップをつけた

一部の徒歩記事に、読んでいるところに合わせて現在地が動くミニマップをつけました。ゲームで画面の隅に出てるアレです。地図上の点にカーソルを合わせると写真が出て、押すとその写真のところまで飛べます。

```svg-diagram
左の本文で酒自販機の写真を読んでいると、右の地図では行き止まりの先の自販機に現在地が重なる。模式図。
<text x="34" y="43">読んでいる記事</text>
<text x="352" y="43">ミニマップ</text>
<rect x="24" y="65" width="264" height="310" rx="18" fill="var(--card)"/>
<g stroke="var(--line)" stroke-width="10" stroke-linecap="round">
  <path d="M48 92h202M48 114h118M48 330h207M48 352h140"/>
</g>
<rect x="42" y="139" width="228" height="166" rx="9" fill="var(--lime)"/>
<path d="M42 264L94 206L169 259L226 210L270 253V296Q270 305 261 305H51Q42 305 42 296Z" fill="var(--accent)" opacity=".5"/>
<g transform="translate(118 155)">
  <rect width="78" height="138" rx="5" fill="var(--card)" stroke="var(--ink)" stroke-width="4"/>
  <rect x="9" y="11" width="60" height="40" rx="3" fill="var(--lime)"/>
  <path d="M19 23v21M32 20v24M45 25v19M58 21v23" stroke="var(--accent)" stroke-width="8"/>
  <text x="12" y="88" font-size="32">酒</text>
  <path d="M54 68h14M14 116h50" stroke="var(--ink)" stroke-width="8"/>
</g>
<rect x="344" y="65" width="272" height="310" rx="18" fill="var(--card)"/>
<path d="M388 65V375M459 65V375M567 65V375M344 118H616M344 223H616M344 311H616" stroke="var(--line)" stroke-width="14"/>
<path d="M352 311H388V118H459V223H567V311H608" stroke="var(--accent)" fill="none" stroke-width="7" stroke-linejoin="round"/>
<g stroke="var(--accent)" stroke-width="5" fill="var(--card)">
  <circle cx="388" cy="311" r="10"/><circle cx="459" cy="118" r="10"/><circle cx="567" cy="311" r="10"/>
</g>
<text x="400" y="98">行き止まり</text>
<text x="480" y="192">自販機</text>
<path d="M269 223H545" stroke="var(--spot)" stroke-width="4" stroke-dasharray="7 7"/>
<circle cx="567" cy="223" r="27" fill="var(--spot)" opacity=".23"/>
<circle cx="567" cy="223" r="15" stroke="var(--card)" stroke-width="5" fill="var(--spot)"/>
```

ところで大宮まで歩いたのは 2022 年の 3 月です。今から GPS ログを取りに行くにはもう一度大宮まで歩く必要があります。嫌すぎる。

幸い写真には撮った場所が入っています。そこで画像アップローダーに「撮影地点を画像 URL に含める」というチェックボックスをつけました。チェックを入れると EXIF を読んで、Markdown にこんな文字列を出します。画像サイズなどは省略しました。

```md
  ![](/blog/1ce85d8864988c20.jpg?lat=35.73464&lng=139.57184&dir=2)
```

酒自販機の緯度経度、そして僕がほぼ真北を向いて酒自販機を撮影していたことがわかります。なんでそんなことまでわかるんだよ

チェックを入れると **Markdown に書いた座標は公開されます**。デフォルトはオフです。この記事の冒頭の写真も、地図の話をするために画像だけ再掲したので座標は入れていません。

あとは記事の先頭に `minimap: enabled` と書くと地図が出ます。めでたしめでたし。

<!-- window break -->

## ところで、文章を読んでいる間の僕はどこにいるんですか？

酒自販機の写真が画面の真ん中にあったら、僕は酒自販機の前にいます。これは良いです。

問題はその手前です。大宮の記事では行き止まりの写真を貼ったあと、

> 歩くのに飽きたため、行き止まりを喜ぶ余裕がなくなってきています。

と書いています。**これを読んでいる間の僕はどこにいるんですか？**

### 写真の位置を測る

まず、コンテンツサーバーのビルド時に全ページから位置情報付きの写真を抜き出し、登場順に並べます。これを `locations` とします。ブログ側からは `GET /alpha/photo-locations/omiya-walk` で一覧を取ってこられます。これがあると、1 ページ目の調布駅を読んでいるときでも、まだ開いていない 2 ページ目の酒自販機を地図に描けます。

一方、ブラウザで `getBoundingClientRect()` して位置を測れるのは今表示しているページの写真です。こちらには写真の上下端と、先ほどの `locations` の何番目だったかを覚えておきます。これを `anchors` とします。

こうすると画像の読み込みで本文がびよ〜んと伸びても、測り直すのは `anchors` だけで済みます。大宮が遠ざかることはありません。

### 写真を見ているときは止まっていてほしい

写真の中心と次の写真の中心の間をずっと等速で動かすと、まだ写真を眺めているのに僕が勝手に歩き始めます。待ってくれ。

そこで、写真全体が画面に収まり、前後の写真が画面に入っていない間はその場にとどまることにしました。例えば、前後の写真が十分離れているときはこうなります。

```svg-diagram
写真の下端が画面に入ってから上端が画面を出るまでは同じ撮影地点に留まる。下のグラフの平らな区間に対応する。
<defs>
  <g id="screen">
    <rect width="164" height="144" rx="12" fill="var(--card)" stroke="var(--line)" stroke-width="3"/>
    <path d="M16 19H145M16 39H101M16 59H142M16 83H117M16 105H144M16 125H92" stroke="var(--line)" stroke-linecap="round" stroke-width="7"/>
  </g>
  <g id="photo">
    <rect width="140" height="64" rx="6" fill="var(--lime)"/>
    <path d="M8 54L46 15L84 54M68 54L101 29L132 54" fill="var(--accent)"/>
    <circle cx="78" cy="18" r="9" fill="var(--card)"/>
  </g>
</defs>
<g text-anchor="middle">
  <text x="116" y="43">全部入った</text><text x="320" y="43">真ん中</text><text x="524" y="43">出ていく直前</text>
  <use href="#screen" x="34" y="63"/><use href="#screen" x="238" y="63"/><use href="#screen" x="442" y="63"/>
  <use href="#photo" x="46" y="143"/><use href="#photo" x="250" y="103"/><use href="#photo" x="454" y="63"/>
  <path d="M116 208V293M320 208V293M524 208V293" stroke="var(--muted)" stroke-dasharray="5 6" stroke-width="2"/>
  <rect x="116" y="242" width="408" height="96" fill="var(--lime)" opacity=".45"/>
  <text x="320" y="273">同じ撮影地点</text>
  <path d="M32 334Q88 294 116 294H524Q552 294 608 246" stroke="var(--accent)" stroke-width="6" fill="none"/>
  <g fill="var(--spot)"><circle cx="116" cy="294" r="9"/><circle cx="320" cy="294" r="9"/><circle cx="524" cy="294" r="9"/></g>
  <text x="320" y="377">下にスクロール →</text>
</g>
```

図の下半分は縦軸が徒歩ルート上の位置、横軸がスクロール量です。例えば高さ 800px の画面に高さ 500px の写真があれば、差の **300px 分スクロールしても一歩も進みません**。

縦長の写真がデカすぎてどうやっても画面に入らないときは、写真の中心を通った瞬間を到着とします。これなら地図の点を押して写真を中央に持ってきたときにも、ちゃんとその場所にいます。

残った文章の区間で、前の写真から次の写真へ移動します。写真と写真の間に長文を書けば書くほど歩くのが遅くなります。**徒歩の速度が僕の文章の長さに依存している。**

<!-- 追記候補：スクロールの速度や、写真の前で止まる時間を調整してみてどうだったか -->

<!-- window break -->

## 曲がり角で家を貫通する問題

ここで、写真 A、B、C の順に直角に曲がって歩いたことにします。勢いよくスクロールして A から C に飛びました。現在地のアイコンがいきなりワープすると目で追えないので、アニメーションをつけましょう。

A の緯度経度から C の緯度経度まで滑らかに動かして……あっ

```svg-diagram
左は A から C に直進して家を横切る。右は写真の添字を補間し、B の角を曲がって C に着く。
<defs>
  <g id="town">
    <rect width="284" height="276" rx="18" fill="var(--card)"/>
    <rect x="74" y="79" width="189" height="176" rx="12" fill="var(--lime)"/>
    <path d="M47 218V49H233" stroke="var(--line)" stroke-width="32" fill="none" stroke-linejoin="round"/>
    <path d="M105 147L149 111L193 147V197H105Z" fill="var(--card)"/>
    <path d="M97 152L149 109L201 152" stroke="var(--ink)" stroke-width="7" fill="none" stroke-linejoin="round"/>
    <path d="M138 197V162H160V197" fill="var(--muted)"/>
  </g>
  <g id="points" fill="var(--ink)" text-anchor="middle">
    <circle cx="47" cy="218" r="16"/><circle cx="47" cy="49" r="16"/><circle cx="233" cy="49" r="16"/>
    <g fill="var(--card)"><text x="47" y="226">A</text><text x="47" y="57">B</text><text x="233" y="57">C</text></g>
  </g>
</defs>
<g text-anchor="middle">
  <text x="166" y="44">緯度経度を補間</text><text x="474" y="44">写真の添字を補間</text>
  <text x="166" y="377" fill="var(--muted)">家を貫通</text><text x="474" y="377" fill="var(--muted)">角を曲がる</text>
</g>
<g transform="translate(24 67)">
  <use href="#town"/>
  <path d="M47 218L233 49" stroke="var(--spot)" stroke-width="7" stroke-dasharray="11 6"/>
  <use href="#points"/>
</g>
<g transform="translate(332 67)">
  <use href="#town"/>
  <path d="M47 218V49H233" stroke="var(--accent)" stroke-width="7" fill="none"/>
  <use href="#points"/>
</g>
```

**不法侵入**

そこでアニメーションさせる値を 1 個にしました。写真の配列の添字です。小数も使います。

- `position = 0` なら A
- `position = 0.7` なら A から B に 7 割進んだところ
- `position = 1` なら B
- `position = 1.5` なら B と C の中間

あとは毎フレームこの値を緯度経度に変換してやれば良いです。端の処理を省くとこんな感じです。

```ts
const i = Math.floor(position)
const ratio = position - i
const from = locations[i]
const to = locations[i + 1]

return {
  lat: from.lat + (to.lat - from.lat) * ratio,
  lng: from.lng + (to.lng - from.lng) * ratio,
}
```

これで A から C に動く途中でちゃんと B を通ります。ちなみに `Math.round(position)` すると今いる区間の近い方の写真が取れるので、これを Google マップへのリンクにも使えます。

この方法は本文中の B の画像がまだ読み込まれておらず、位置を測れないときにも使えます。全ページの `locations` には既に B が入っているので。

Q. そもそも曲がり角で写真を撮らなかったら？<br>
A. **貫通します。**

あくまで写真を直線で結んだだけです。一応、隣り合う 2 枚が 3 km より離れているときは電車移動とか別の日の可能性があるので、線を引かないようにしています。

<!-- window break -->

## 地図の上に React のコンポーネントを置きたい

地図の描画には [Leaflet](https://leafletjs.com/) と[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)を使っています。ここで地図上の撮影地点にマウスカーソルを乗せたときに、写真をぬっと出したいです。

つまみネットには既に React から使える `HoverCard` があります。ところがマーカーの DOM を作るのは Leaflet です。せっかくなので分業していただきましょう。

```svg-diagram
Leaflet が地図の座標に空の div を置く。React は createPortal で同じ div に写真リンクを描画する。
<rect x="24" y="24" width="592" height="352" rx="16" fill="var(--card)"/>
<g stroke="var(--line)" stroke-width="14">
  <path d="M66 273H574M66 330H574M119 241V354M247 241V354M366 241V354M529 241V354"/>
</g>
<path d="M62 330H247V273H529V343" fill="none" stroke="var(--accent)" stroke-width="6"/>
<circle cx="247" cy="273" r="21" fill="var(--card)" stroke="var(--accent)" stroke-width="5"/>
<path d="M247 154V247" stroke-dasharray="6 6" stroke="var(--spot)" stroke-width="4"/>
<path d="M234 235L247 248L260 235" stroke="var(--spot)" stroke-width="4" fill="none"/>
<rect x="66" y="52" width="210" height="89" rx="13" fill="var(--lime)"/>
<text x="88" y="88">写真のリンク</text>
<text x="88" y="118" fill="var(--muted)">HoverCard</text>
<circle cx="247" cy="141" r="16" fill="var(--spot)" stroke="var(--card)" stroke-width="4"/>
<text x="317" y="83" font-size="26">React</text>
<text x="317" y="119" fill="var(--muted)">中身を描く</text>
<text x="273" y="194" font-family="monospace" fill="var(--muted)">createPortal</text>
<rect x="296" y="243" width="270" height="92" rx="9" fill="var(--card)"/>
<text x="317" y="277" font-size="26">Leaflet</text>
<text x="317" y="312" fill="var(--muted)">空の div を動かす</text>
```

Leaflet に何も入っていないマーカーを作ってもらい、その DOM 要素を `createPortal` の第 2 引数に渡しています。

```tsx
createPortal(
  <WalkMinimapPhoto
    value={index}
    render={<HoverCardTrigger controller={preview} payload={index} href={href} />}
  />,
  container,
  index,
)
```

これで地図をグリグリ動かしても勝手に写真のリンクがついてきます。緯度経度から画面上の座標を求める計算を React 側で一切しなくて良い！ 助かる

### WalkMinimapPhoto って何

今回、ミニマップを作るのに [ui-sdk](https://www.npmjs.com/package/@ui-sdk/react) を使っています。先ほどの `WalkMinimapPhoto` はこれで作った部品です。

例えば「写真の点をクリックしたら何枚目の写真が選ばれたかを通知する」「地図の外にある点には Tab キーでフォーカスできないようにする」という挙動は、点の見た目を変えても共通にしたいです。

そこで `definePrimitive` でミニマップの状態と操作を定義し、どの部品にどんなイベントや属性をつけるかを `slots` に書きます。写真の点だとこんな感じです。ちょっと省略しています。

```ts
photo: slot({
  props: { value: 'number' },
  attrs: (state, { props }) => ({
    tabindex: state.visiblePhotos.includes(props.value) ? undefined : '-1',
  }),
  on: {
    click: (event, { props, api }) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      api.selectPhoto(props.value)
    },
  },
})
```

この定義を `createParts` に渡すと React のコンポーネントができます。`photo` に対応するのが `WalkMinimapPhoto` です。先ほどの `render` で `HoverCardTrigger` を渡すと、**写真を選ぶリンクとプレビューを出すトリガーの仕事を、1 個の `a` 要素にやってもらえます**。普通のクリックだけ横取りしているので、別タブで開いたりリンクをコピーしたりもできます。

ほかにも本文のスクロールを監視する `Root`、Leaflet の地図を置く `Map`、撮影方向を向く矢印の `Direction` などがあります。スマホで地図を閉じても右下の矢印だけ方角が変わるのは、本文の監視を `Root` に持たせたからです。`Map` がなくても動きます。

<!-- 追記候補：ui-sdk で実際に自作の primitive を書いてみた感想 -->

<!-- window break -->

## 一度行ったところに二度と行けない

最後にバグの話をします。地図から別のページにある写真を選ぶときは、例えば冒頭のリンクなら

```
/blog/omiya-walk/2#photo-1ce85d8864988c20.jpg
```

に遷移します。写真の指定にファイル名を使っているので、手前に別の写真を追加してもリンク先がずれません。万が一、同じ酒自販機の写真をもう一度貼りたくなったときは、2 回目の ID に `~2` がつきます。

本文が表示されて写真の位置が測れたところで、該当する写真を画面中央に持ってきます。

これ、最初はうまくいっていたのですが、**一度開いたことのあるページに戻ってくると毎回スクロール位置が 0px になる**というバグがありました。なんでだよ

修正はこれです。

```diff
- router.push(photoHref(photo))
+ router.push(photoHref(photo), { scroll: false })
```

写真までスクロールさせたいミニマップと、ページの先頭までスクロールさせたいルーターが戦っていました。今回はルーターにお休みいただきます。

さらに、ここで先に現在地を計算してから写真のところまでスクロールすると、地図上の僕が一瞬ページの先頭に現れてから酒自販機に向かって爆走します。**そんなに酒自販機が見たいのか？**

なので写真の位置を測り、目的の写真までスクロールし、移動後の画面を使って現在地を求める、という順番にしています。

## おわりに

ということで、つまみネットの徒歩記事にミニマップがつきました。[実装はこちら](https://github.com/trpfrog/trpfrog.net/pull/203)です。

<!-- 追記候補：実際に昔の徒歩記事を読み返してみて面白かったこと、次にやりたいこと -->

ちなみに冒頭の酒自販機ですが、[1 ページ目の調布駅に戻る](/blog/omiya-walk#photo-172cbc8c0803086f.jpg)こともできます。

**帰るのが簡単すぎる。** 徒歩もこうなってほしい。

それでは！
