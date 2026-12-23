const Joi = require("joi");

const registerSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required().messages({
        "string.empty": "Full name is required.",
        "string.min": "Full name must be at least 2 characters."
    }),
    email: Joi.string().trim().email({ tlds: { allow: false } }).max(150).required().messages({
        "string.empty": "Email is required.",
        "string.email": "Please enter a valid email address."
    }),
    companyName: Joi.string().trim().max(150).allow("", null),
    phone: Joi.string().trim().max(30).allow("", null),
    password: Joi.string().min(8).max(128).required().messages({
        "string.empty": "Password is required.",
        "string.min": "Password must be at least 8 characters."
    }),
    confirmPassword: Joi.any().valid(Joi.ref("password")).required().messages({
        "any.only": "Passwords do not match.",
        "any.required": "Please confirm your password."
    })
});

const loginSchema = Joi.object({
    email: Joi.string().trim().email({ tlds: { allow: false } }).required().messages({
        "string.empty": "Email is required.",
        "string.email": "Please enter a valid email address."
    }),
    password: Joi.string().required().messages({
        "string.empty": "Password is required."
    })
});

module.exports = {
    registerSchema,
    loginSchema
};
