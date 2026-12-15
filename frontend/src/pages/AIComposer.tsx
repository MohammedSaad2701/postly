import { useEffect, useState } from "react"
import { PLATFORMS } from "../assets/assets"
import { ArrowRightIcon, Calendar1Icon, Clock1Icon, HistoryIcon, Loader2Icon, TimerIcon, WandIcon, XIcon } from "lucide-react"
import api from "../api/axios"
import toast from "react-hot-toast"
/* eslint-disable @typescript-eslint/no-explicit-any */
function AIComposer() {
  const [prompt, setPrompt] = useState("")
  const [tone, setTone] = useState("Professional")
  const [generateImage, setGenerateImage] = useState(true)
  const [loading, setLoading] = useState(false)
  const [generations, setGenerations] = useState<any[]>([])
  
  const [activeScheduler, setActiveScheduler] = useState<any>(null)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [scheduledDate, setScheduledDate] = useState("")
  const [scheduledTime, setScheduledTime] = useState("")

  const [scheduling, setScheduling] = useState(false)

  useEffect(() => {
    let isMounted = true;

    const fetchGenerations = async () => {
      try {
        const { data } = await api.get("/api/posts/generations");
        if (isMounted) {
          const generationList = Array.isArray(data) ? data : data?.generations;
          if (!Array.isArray(generationList)) {
            throw new Error("Unexpected response while loading generations");
          }
          setGenerations(generationList);
        }
      } catch (error: any) {
        toast.error(error.response?.data?.message || error.message);
      }
    };

    fetchGenerations();

    return () => {
      isMounted = false;
    };
  }, []);

  const tones = [
    "Professional",
    "Casual",
    "Funny",
    "Creative",
    "Excited",
  ]

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt")
      return
    }
    setLoading(true)

    try {
      const { data } = await api.post("/api/posts/generate", { prompt, tone, generateImage }, { timeout: 60000 })
      const generationData = data.data || data;
      setGenerations((prev) => [generationData, ...prev])
      setActiveScheduler(generationData)
      if (generationData.captionFallback) {
        toast("Image ready. Caption unavailable, so review and edit your prompt before scheduling.", { duration: 7000 })
      } else if (data.imageError) {
        toast.error(`Post created, but image generation failed: ${data.imageError}`)
      } else {
        toast.success(generationData.illustration ? "Post ready with a generated illustration. FLUX was unavailable." : "Content generated successfully!")
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Generation failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleSchedule = async () => {
    if (!activeScheduler) return
    if (!activeScheduler.content.trim()) {
      toast.error("Enter a caption before scheduling")
      return
    }
    if (selectedPlatforms.length === 0) {
      toast.error("Select at least one platform")
      return
    }

    if (!scheduledDate || !scheduledTime) {
      toast.error("Please select both date and time")
      return
    }

    const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}`).toISOString()
    setScheduling(true)
    
    try {
      await api.post("/api/posts", {
        content: activeScheduler.content,
        mediaUrl: activeScheduler.mediaUrl?.startsWith("data:") ? undefined : activeScheduler.mediaUrl,
        storedImageId: activeScheduler.mediaUrl?.startsWith("data:") ? activeScheduler._id : undefined,
        mediaType: activeScheduler.mediaType,
        platforms: selectedPlatforms,
        scheduledFor,
        status: "scheduled"
      });
      toast.success("AI Post scheduled successfully!");
      setActiveScheduler(null)
      setScheduledDate("");
      setScheduledTime("");
      setSelectedPlatforms([]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20 animate-in fade-in duration-700">
      <div className="space-y-6 text-center mt-20">
        <h1 className="text-3xl text-slate-700 tracking-tight font-medium">What should we create today?</h1>
      </div>

      <div className="relative group mt-12">
        <textarea
          className="w-full px-6 py-6 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 transition resize-none h-40"
          placeholder="Share your idea... (e.g., Big news! We are launching our new product today. Check it out now!)" 
          value={prompt} 
          onChange={(e) => setPrompt(e.target.value)}
        />

        <div className="absolute bottom-4 right-2.5 flex items-center gap-3 text-sm">
          <button 
            type="button"
            disabled={loading}
            onClick={() => setGenerateImage(!generateImage)}
            className="flex items-center gap-3 bg-amber-50 py-2 px-3 rounded-none border border-amber-200"
          >
            <span className="text-xs font-medium text-amber-800">AI Image</span>
            <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${generateImage ? "bg-amber-500" : "bg-slate-200"}`}>
              <span className={`pointer-events-none size-4 transform translate-y-0.5 rounded-full bg-white transition ${generateImage ? "translate-x-4.5" : "translate-x-0.5"}`} />
            </div>
          </button>

          <button 
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="bg-amber-400 hover:bg-amber-500 text-slate-900 flex items-center gap-2 px-4 py-2 rounded-none font-medium transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                <span role="status">{generateImage ? "Creating post & image…" : "Writing caption…"}</span>
              </>
            ) : (
              <>
                <span>Generate</span>
                <ArrowRightIcon className="size-4" />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {tones.map((t) => (
          <button 
            key={t} 
            type="button"
            onClick={() => setTone(t)}
            className={`px-4 py-1.5 rounded-none text-sm transition-all border ${
              tone === t 
                ? "bg-amber-400 border-amber-400 text-slate-900 font-medium"
                : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-6 pt-12 border-t border-slate-100">
        <div className="flex items-center justify-between text-slate-600">
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-5" />
            <h2 className="text-xl font-medium">Recent Generations</h2>
          </div>
          <span className="text-sm text-slate-500 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-full font-medium">
            {generations.length} total
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {generations.map((gen) => (
            <div 
              key={gen._id} 
              className="group bg-white rounded-none border border-slate-200 p-5 hover:border-amber-300 transition-all relative overflow-hidden flex flex-col justify-between"
            >
              <div className="flex flex-col h-full space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                    {new Date(gen.createdAt).toLocaleString()}
                  </span>
                  <span className="text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded-none font-medium">
                    {gen.illustration && "Illustration · "}{gen.tone}
                  </span>
                </div>
                
                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed flex-1">
                  {gen.content}
                </p>

                {gen.mediaUrl && (
                  <div className="rounded-xl overflow-hidden border border-slate-50 bg-slate-50">
                    <img 
                      src={gen.mediaUrl} 
                      alt="Generation Preview" 
                      className="w-full aspect-video object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button 
                    type="button"
                    onClick={() => setActiveScheduler(gen)}
                    className="flex-1 bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs py-2.5 rounded-none font-medium transition-all"
                  >
                    {gen.mediaUrl?.startsWith("data:") ? "Preview & download" : "Schedule Post"}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {generations.length === 0 && (
            <div className="col-span-full py-20 text-center space-y-2">
              <div className="size-12 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto text-slate-300">
                <WandIcon className="size-6" />
              </div>
              <p className="text-sm text-slate-400 font-medium">
                No content generated yet. Click generate to get started!
              </p>
            </div>
          )}
        </div>
      </div>

      {activeScheduler && (
        <div className="fixed inset-0 min-h-screen z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/30">
              <h3 className="text-base font-medium text-slate-700">Schedule Generation</h3>
              <button 
                type="button"
                onClick={() => setActiveScheduler(null)}
                className="p-2 rounded-none hover:bg-slate-100 text-slate-400 transition-colors"
              >
                <XIcon className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-4">
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-2">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Prompt</span>
                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">{activeScheduler.prompt}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{activeScheduler.captionFallback ? "Original prompt · edit before scheduling" : "Generated Post"}{activeScheduler.illustration && " · Illustration"}</span>
                <textarea
                  aria-label="Post caption"
                  className="w-full min-h-32 text-slate-800 text-sm leading-relaxed"
                  value={activeScheduler.content}
                  onChange={(event) => setActiveScheduler({ ...activeScheduler, content: event.target.value })}
                />
                {activeScheduler.mediaUrl?.startsWith("data:") && (
                  <div className="text-sm text-amber-900">
                    Saved in Postly. Cloudinary upload failed. Scheduling will retry the upload.
                    <a className="block underline font-semibold mt-2" href={activeScheduler.mediaUrl} download="postly-image">Download image</a>
                  </div>
                )}
                {activeScheduler.mediaUrl && (
                  <img 
                    src={activeScheduler.mediaUrl} 
                    alt="preview"
                    className="w-full max-h-96 object-contain rounded-xl border border-slate-200 shadow-sm"
                  />
                )}
              </div>
            </div>

            <div className="p-8 bg-slate-50/50 border-t border-slate-100 space-y-6">
              <div className="space-y-6">
                <div>
                  <label className="block text-xs text-slate-600 uppercase tracking-widest mb-3 font-medium">Select channels</label>
                  <div className="flex flex-wrap gap-2">
                    {PLATFORMS.map((p) => {
                      const active = selectedPlatforms.includes(p.id)
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSelectedPlatforms((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((x) => x !== p.id)
                                : [...prev, p.id]
                            )
                          }
                          className={`p-2.5 rounded-none border text-xs transition-colors ${
                            active 
                              ? "bg-amber-400 border-amber-400 text-slate-900"
                              : "bg-white border-slate-200 text-slate-400 hover:border-slate-300"
                          }`}
                        >
                          <p.icon className="size-4.5" />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <Calendar1Icon className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input 
                      type="date" 
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-none text-slate-900 text-sm focus:outline-none transition-all"
                      onChange={(e) => setScheduledDate(e.target.value)} 
                      value={scheduledDate}
                    />
                  </div>

                  <div className="relative">
                    <Clock1Icon className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input 
                      type="time" 
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-none text-slate-900 text-sm focus:outline-none transition-all"
                      onChange={(e) => setScheduledTime(e.target.value)} 
                      value={scheduledTime}
                    />
                  </div>
                </div>
              </div>

              <button 
                type="button"
                onClick={handleSchedule} 
                disabled={scheduling}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-none bg-amber-400 text-slate-900 hover:bg-amber-500 transition-colors font-medium text-sm disabled:opacity-50"
              >
                {scheduling ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" />
                    <span>Scheduling...</span>
                  </>
                ) : (
                  <>
                    <TimerIcon className="size-4" />
                    <span>Schedule Post</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AIComposer