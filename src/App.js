import { useState, useRef, useEffect } from "react";
import { Sparkles, Loader2, HeartHandshake } from "lucide-react";

const App = () => {
  const [inputCode, setInputCode] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showError, setShowError] = useState(false);

  const analysisRef = useRef(null);

  useEffect(() => {
    if (analysis && analysisRef.current) {
      analysisRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [analysis]);

  const callGeminiAPI = async (prompt) => {
    let chatHistory = [];
    chatHistory.push({ role: "user", parts: [{ text: prompt }] });
    const payload = { contents: chatHistory };
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
 // 🔑 Add your Gemini API key here
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    let response = null;
    let retries = 0;
    const maxRetries = 5;
    const initialDelay = 1000;

    while (retries < maxRetries) {
      try {
        response = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (response.status === 429) {
          const delay = initialDelay * Math.pow(2, retries);
          console.warn(
            `API call limit reached. Retrying in ${delay / 1000}s...`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          retries++;
          continue;
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `API call failed with status ${response.status}: ${errorText}`
          );
        }

        const result = await response.json();
        const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
          throw new Error("API response was empty or malformed.");
        }

        return text;
      } catch (err) {
        console.error("API call error:", err);
        setError(`Failed to fetch analysis: ${err.message}`);
        setShowError(true);
        setIsLoading(false);
        return null;
      }
    }

    throw new Error("Maximum retries exceeded. The API is not responding.");
  };

  const handleResurrect = async () => {
    if (!inputCode.trim()) {
      setError("Please paste some code to get started.");
      setShowError(true);
      return;
    }

    setIsLoading(true);
    setAnalysis(null);
    setError(null);
    setShowError(false);

    const prompt = `You are a senior software engineer acting as a hackathon mentor for a "Code Resurrection" event. The goal is to help a developer breathe new life into an old, abandoned project.

Analyze the code below and provide guidance in a friendly, encouraging, and helpful tone.

**Instructions:**
1.  **Code Analysis:** Briefly identify the language and explain what the code appears to do. Keep this section concise.
2.  **Critique:** Point out potential issues, outdated practices, or areas for improvement (e.g., performance, readability, security). Be constructive, not critical.
3.  **Resurrection Plan:** Provide specific, actionable suggestions on how to refactor, expand, or reinvent the project. Suggest new features or technologies that could be integrated to make it more modern and useful. Use a bulleted list for these suggestions.

Here is the dead code:\n\n\`\`\`\n${inputCode}\n\`\`\``;

    try {
      const result = await callGeminiAPI(prompt);
      if (result) {
        setAnalysis(result);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-8 font-sans antialiased flex flex-col items-center">
      <div className="w-full max-w-4xl space-y-8">
        <header className="text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            Code Resurrection Hackathon
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Breathe new life into your old projects.
          </p>
        </header>

        <section className="bg-gray-800 rounded-2xl shadow-xl p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <label
                htmlFor="code-input"
                className="block text-xl font-bold text-gray-200"
              >
                1. Dig Up Your Code
              </label>
              <p className="text-sm text-gray-400">
                Paste your abandoned code snippet below.
              </p>
              <textarea
                id="code-input"
                className="w-full h-64 md:h-96 bg-gray-700 border border-gray-600 rounded-xl p-4 font-mono text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all"
                placeholder="Paste your code here..."
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
              ></textarea>
            </div>
          </div>
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleResurrect}
              disabled={isLoading}
              className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold rounded-full shadow-lg transition-transform duration-200 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Resurrect Code
                </>
              )}
            </button>
          </div>
          {showError && error && (
            <div className="mt-4 p-4 bg-red-800 text-red-200 rounded-xl border border-red-700">
              <p className="font-semibold">Oops! Something went wrong:</p>
              <p className="text-sm">{error}</p>
            </div>
          )}
        </section>

        {analysis && (
          <section
            ref={analysisRef}
            className="bg-gray-800 rounded-2xl shadow-xl p-6"
          >
            <h2 className="text-2xl md:text-3xl font-bold text-gray-200 flex items-center gap-2">
              <HeartHandshake className="text-pink-500" size={28} />
              Your Resurrection Plan
            </h2>
            <div
              className="prose prose-invert mt-4 w-full"
              dangerouslySetInnerHTML={{
                __html: analysis.replace(/\n/g, "<br />"),
              }}
            ></div>
          </section>
        )}
      </div>
    </div>
  );
};

export default App;
