export function CrtSignalFilter() {
  return (
    <svg className="crt-filter-definitions" width="0" height="0" aria-hidden="true">
      <defs>
        <filter id="crt-signal" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            id="crt-slice-field"
            type="turbulence"
            baseFrequency="0 0.3"
            numOctaves="1"
            result="slices"
          />
          <feComponentTransfer in="slices" result="horizontal">
            <feFuncR type="discrete" tableValues=".125 .25 .375 .5 .625 .75 .875" />
            <feFuncG type="linear" slope="0" intercept=".5" />
          </feComponentTransfer>
          <feDisplacementMap
            in="SourceGraphic"
            in2="horizontal"
            xChannelSelector="R"
            yChannelSelector="G"
            scale="8"
          />
        </filter>
      </defs>
    </svg>
  );
}
