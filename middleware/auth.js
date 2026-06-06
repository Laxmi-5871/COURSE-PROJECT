const auth = (req, res, next) => {

    console.log("Authentication Success");

    next();

};

module.exports = auth;