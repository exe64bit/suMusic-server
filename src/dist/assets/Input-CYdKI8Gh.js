import{c as l,r as i,j as a}from"./index-q8MK9qWn.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]],y=l("eye-off",p);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]],j=l("eye",h);function w(c){var s;const t={};if(!((s=c==null?void 0:c.errors)!=null&&s.length))return t;for(const e of c.errors){if(!(e!=null&&e.field)||!(e!=null&&e.message))continue;const n=e.field.split(".").pop();n&&!t[n]&&(t[n]=e.message)}return t}const b=i.forwardRef(function({label:t,error:s,hint:e,id:n,className:r="",rightElement:o=null,...x},f){const u=i.useId(),d=n||u;return a.jsxs("div",{className:"w-full space-y-1.5",children:[t&&a.jsx("label",{htmlFor:d,className:"block text-xs font-medium uppercase tracking-wider text-[#a1a1aa]",children:t}),a.jsxs("div",{className:"relative",children:[a.jsx("input",{ref:f,id:d,"aria-invalid":!!s,className:`w-full rounded-md border bg-[#111111] px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717a] focus:outline-none ${s?"border-white/70 focus:border-white":"border-[#272727] focus:border-white/60"} ${o?"pr-10":""} ${r}`,...x}),o&&a.jsx("div",{className:"absolute inset-y-0 right-0 flex items-center pr-2.5",children:o})]}),s&&a.jsx("p",{className:"text-xs text-white/90",children:s}),!s&&e&&a.jsx("p",{className:"text-xs text-[#71717a]",children:e})]})});export{y as E,b as I,j as a,w as m};
