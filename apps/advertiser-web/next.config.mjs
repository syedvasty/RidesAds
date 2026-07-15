const securityHeaders=[
  {key:'Content-Security-Policy',value:"default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; upgrade-insecure-requests"},
  {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
  {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'},
];
export default {poweredByHeader:false,async headers(){return[{source:'/(.*)',headers:securityHeaders}]}};
