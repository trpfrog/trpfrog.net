// すべての図で共通の配色。記事側は色の役割だけを指定する。
const palette = `
  :root {
    --paper: #f4f9e9;
    --card: #fff;
    --ink: #163600;
    --muted: #516747;
    --line: #d7e6be;
    --accent: #558d21;
    --lime: #c0e179;
    --spot: #e75a22;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --paper: #192014;
      --card: #273121;
      --ink: #eff9df;
      --muted: #bbcbaa;
      --line: #425336;
      --accent: #a9dc64;
      --lime: #3d4d22;
      --spot: #ff9567;
    }
  }
`

export function SvgDiagram({ title, body }: { title: string; body: string }) {
  // SVG は画像としてのみ読み込み、記事に書いたマークアップを iframe の HTML として解釈させない。
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
    <style>
      ${palette}
      svg { font: 600 22px system-ui, sans-serif; fill: var(--ink) }
    </style>
    <rect width="640" height="400" fill="var(--paper)"/>
    ${body}
  </svg>`
  const srcDoc = `<!doctype html>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <meta name="color-scheme" content="light dark">
    <style>body { margin: 0 } img { display: block; width: 100% }</style>
    <img alt="" src="data:image/svg+xml,${encodeURIComponent(svg)}">`

  return (
    <iframe
      title={title}
      sandbox=""
      srcDoc={srcDoc}
      className="tw:block tw:w-full tw:my-5 tw:rounded-xl tw:border-0"
      style={{ aspectRatio: '640 / 400', colorScheme: 'light dark' }}
    />
  )
}
