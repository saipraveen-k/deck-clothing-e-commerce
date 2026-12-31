import next from "eslint-config-next/core-web-vitals"

const config = [
  ...next,
  // Product images come from the admin, from any host
  { rules: { "@next/next/no-img-element": "off" } },
]

export default config
