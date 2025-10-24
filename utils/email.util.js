import nodemailer from "nodemailer"

export const sendEmail = async (email, subject, html) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "ukashacoder@gmail.com",
            pass: "wsxk oetl oyqg xmrl",
        },
    });

    await transporter.sendMail({
        from: '"Food SAAS" <ukashacoder@gmail.com>',
        to: email,
        subject: subject,
        html: html
    });
}