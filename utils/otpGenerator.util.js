export const otpGenerator = () => {
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const otpExpiresAt = Date.now() + 10 * 60 * 1000
    return {otp, otpExpiresAt}
}