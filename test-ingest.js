const pitch = {
  source: 'gmail',
  sender: 'jane@neuralhealth.io',
  subject: 'Seed Round - NeuralHealth (AI Diagnostics)',
  content: `Hi VC Team, 
  
My name is Jane Doe, CEO and co-founder of NeuralHealth alongside my CTO, John Smith. We are building the next generation of AI-powered diagnostic tools for radiologists. 

We recently hit $300k in ARR and are growing at 15% MoM. We are currently raising a $3M Seed round on a $15M post-money valuation to scale our engineering team and get FDA clearance. 

We do have a slightly high burn rate right now ($80k/mo) due to compute costs, but we expect that to drop significantly next quarter.

Would love to chat!

Best,
Jane`
};

async function test() {
  console.log("Simulating incoming email payload...");
  const res = await fetch('http://localhost:3000/api/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pitch)
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

test();
