console.log("SCRIPT LOADED");

document.getElementById("loginForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const role = document.getElementById("role").value;

    if (!email || !password || !role) {
        alert("Please fill all fields");
        return;
    }

    try {
        const res = await fetch("http://localhost:5001/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password,
                role
            })
        });

        const data = await res.json();

        console.log("Response:", data);
        
        console.log("Login Response:", data);

        if (data.message === "Login Successful") {
            console.log(data);
console.log(data.user);

            // SAVE USER DATA
            localStorage.setItem("user_id", data.user.id);
            localStorage.setItem("user_role", data.user.role);
            localStorage.setItem("user_email", data.user.email);

            alert("Login Successful");

            if (data.user.role === "agent") {
                window.location.href = "agent-dashboard.html";
            } else {
                window.location.href = "customer-dashboard.html";
            }

        } else {
            alert(data.message);
        }

    } catch (error) {
        console.error(error);
        alert("Server not responding");
    }
});