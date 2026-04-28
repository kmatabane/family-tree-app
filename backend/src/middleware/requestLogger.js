const RESET  = '\x1b[0m'
const GREEN  = '\x1b[32m'
const YELLOW = '\x1b[33m'
const RED    = '\x1b[31m'
const GREY   = '\x1b[90m'

function colour(status) {
  if (status >= 500) return RED
  if (status >= 400) return YELLOW
  return GREEN
}

export function requestLogger(req, res, next) {
  const start = Date.now()

  res.on('finish', () => {
    const ms  = Date.now() - start
    const col = colour(res.statusCode)
    console.log(
      `${GREY}${new Date().toISOString()}${RESET}  ` +
      `${col}${req.method.padEnd(7)}${RESET}` +
      `${req.originalUrl.padEnd(40)} ` +
      `${col}${res.statusCode}${RESET}  ` +
      `${GREY}${ms}ms${RESET}`,
    )
  })

  next()
}
