const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Base URL 
const REMOTE_API = 'http://wd.etsisi.upm.es:10000';



const mockRecords = [
    {"username":"dinoUser","punctuation":4500,"ufos":1,"disposedTime":60,"recordDate":1698761711227},
    {"username":"yago","punctuation":3900,"ufos":5,"disposedTime":60,"recordDate":1732531998866},
    {"username":"user1","punctuation":3800,"ufos":9,"disposedTime":60,"recordDate":1765816923206},
    {"username":"user1","punctuation":3650,"ufos":5,"disposedTime":120,"recordDate":1764782442055},
    {"username":"user2","punctuation":3400,"ufos":5,"disposedTime":60,"recordDate":1764198419335},
    {"username":"user1","punctuation":3200,"ufos":5,"disposedTime":60,"recordDate":1781942813073},
    {"username":"user1","punctuation":3150,"ufos":5,"disposedTime":60,"recordDate":1781945643049},
    {"username":"user1","punctuation":3000,"ufos":5,"disposedTime":60,"recordDate":1764955290058},
    {"username":"user2","punctuation":2825,"ufos":9,"disposedTime":60,"recordDate":1765831573145},
    {"username":"yago","punctuation":2800,"ufos":5,"disposedTime":60,"recordDate":1731106575168}
];

// Handles user login requests
app.post('/users/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const formData = new URLSearchParams(req.body);
        const response = await fetch(`${REMOTE_API}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString(),
            signal: AbortSignal.timeout(2000)
        });
        
        const data = await response.json();
        
        // If remote server returns an error/404, throw to trigger fallback simulation
        if (!response.ok) {
            throw new Error(`Remote server responded with status ${response.status}`);
        }
        
        const token = response.headers.get('Authorization');
        if (token) res.setHeader('Authorization', token);
        return res.status(response.status).json(data);
        
    } catch (error) {
        console.log("University server unreachable or returned error. Using local simulation fallback...");
        
        // Simulating the university login check for user1 and user2
        if ((username === 'user1' && password === 'user1') || (username === 'user2' && password === 'user2')) {
            const simulationToken = `Simulated-UFO-Token-for-${username}-${Date.now()}`;
            res.setHeader('Authorization', simulationToken);
            return res.status(200).json({ token: simulationToken, status: "success" });
        } else {
            return res.status(401).json({ message: "Invalid credentials (Simulation Mode)" });
        }
    }
});

// Fetches game records
app.get('/records', async (req, res) => {
    try {
        const response = await fetch(`${REMOTE_API}/records`, { signal: AbortSignal.timeout(2000) });
        const data = await response.json();
        return res.status(response.status).json(data);
    } catch (error) {
        console.log("University records unreachable. Using local records fallback...");
        return res.status(200).json(mockRecords);
    }
});

app.listen(10000, () => {
    console.log('🛸 Local proxy server with smart fallback running on http://localhost:10000');
});
