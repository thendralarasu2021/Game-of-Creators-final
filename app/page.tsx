'use client'
import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { Trophy, TrendingUp, RefreshCw, ThumbsUp, Eye, Globe, Briefcase, DollarSign } from 'lucide-react'

export default function Home() {
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [posts, setPosts] = useState<any[]>([])
  const [campaigns, setCampaigns] = useState<any[]>([]) // <-- New: Brands
  const [stats, setStats] = useState({ totalLikes: 0, rank: 0 })

  useEffect(() => {
    const init = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUser(user)
          await fetchGlobalPosts()
          await fetchCampaigns() // <-- New: Fetch Brands
          await calculateRank(user.id)

          // Real-time listener
          supabase.channel('realtime-posts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => {
              fetchGlobalPosts(); calculateRank(user.id);
            })
            .subscribe()
        }
      } catch (err) { console.error(err) } 
      finally { setLoading(false) }
    }
    init()
  }, [])

  const fetchGlobalPosts = async () => {
    const { data } = await supabase.from('posts').select(`*, users ( name, avatar_url )`).order('created_at', { ascending: false })
    if (data) setPosts(data)
  }

  // New: Fetch Campaigns
  const fetchCampaigns = async () => {
    const { data } = await supabase.from('campaigns').select('*')
    if (data) setCampaigns(data)
  }

  const calculateRank = async (myUserId: string) => {
    const { data: allUsers } = await supabase.from('users').select('id, total_likes').order('total_likes', { ascending: false })
    if (allUsers) {
      const myRank = allUsers.findIndex(u => u.id === myUserId) + 1
      const myData = allUsers.find(u => u.id === myUserId)
      setStats({ rank: myRank > 0 ? myRank : allUsers.length + 1, totalLikes: myData?.total_likes || 0 })
    }
  }

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({ provider: 'linkedin_oidc', options: { redirectTo: `${location.origin}/auth/callback` } })
  }

  const handleLogout = async () => { await supabase.auth.signOut(); setUser(null) }

  const simulateLinkedInFetch = async () => {
    if (!user) return;
    const randomLikes = Math.floor(Math.random() * 50) + 10;
    await supabase.from('posts').insert({
      user_id: user.id, content: `Updated my analysis on GenAI trends! 🚀 #${Math.floor(Math.random() * 1000)}`,
      likes: randomLikes, views: Math.floor(Math.random() * 500) + 100
    })
    const { data: userData } = await supabase.from('users').select('total_likes').eq('id', user.id).single()
    await supabase.from('users').update({ total_likes: (userData?.total_likes || 0) + randomLikes }).eq('id', user.id)
  }

  if (loading) return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading Engine...</div>

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white">
        <h1 className="text-6xl font-extrabold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600">Game of Creators</h1>
        <p className="text-gray-400 mb-8">Join the Ultimate Leaderboard & Get Sponsored</p>
        <button onClick={handleLogin} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-full shadow-lg">Connect LinkedIn</button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600">Creator Dashboard</h1>
          <p className="text-gray-400">Competing against Top Creators</p>
        </div>
        <div className="flex items-center gap-4">
            <img src={user.user_metadata.avatar_url || user.user_metadata.picture} className="w-10 h-10 rounded-full border border-blue-500"/>
            <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-400">Sign Out</button>
        </div>
      </header>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10"><Trophy size={64} /></div>
          <p className="text-gray-400 mb-2">Global Rank</p>
          <h2 className="text-5xl font-bold text-yellow-400">#{stats.rank}</h2>
        </div>
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl shadow-2xl">
          <p className="text-gray-400 mb-2">Total Engagement</p>
          <h2 className="text-5xl font-bold text-blue-400">{stats.totalLikes}</h2>
        </div>
        <div className="bg-gradient-to-br from-blue-900 to-purple-900 p-6 rounded-2xl shadow-2xl flex flex-col justify-center items-center cursor-pointer hover:opacity-90" onClick={simulateLinkedInFetch}>
          <RefreshCw size={32} className="mb-2 animate-spin-slow" />
          <h3 className="text-xl font-bold">Post & Compete</h3>
          <p className="text-xs text-blue-200">Simulate new engagement</p>
        </div>
      </div>

      {/* BRAND SPONSORSHIPS SECTION (New!) */}
      <h3 className="text-2xl font-bold mb-4 flex items-center gap-2"><Briefcase className="text-green-400"/> Active Sponsorships (For You)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        {campaigns.map((camp) => (
          <div key={camp.id} className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-green-500 transition-all cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <img src={camp.brand_logo} alt={camp.brand_name} className="w-8 h-8 rounded-full bg-white p-1"/>
              <span className="font-bold">{camp.brand_name}</span>
            </div>
            <h4 className="text-sm font-semibold mb-2">{camp.title}</h4>
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span className="flex items-center gap-1 text-green-400"><DollarSign size={12}/> {camp.budget}</span>
              <span className="bg-green-900 text-green-300 px-2 py-1 rounded-full">{camp.status}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Community Feed */}
      <h3 className="text-2xl font-bold mb-4 flex items-center gap-2"><Globe className="text-blue-400"/> Global Arena (Live)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
            <div key={post.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-blue-500 transition-all">
              <div className="flex items-center gap-3 mb-4">
                <img src={post.users?.avatar_url || "https://cdn-icons-png.flaticon.com/512/149/149071.png"} className="w-10 h-10 rounded-full object-cover border border-gray-600" />
                <div>
                    <p className="font-bold text-sm text-white">{post.users?.name || "Unknown Creator"}</p>
                    <p className="text-xs text-gray-500">LinkedIn Creator</p>
                </div>
              </div>
              <p className="text-gray-300 mb-4 line-clamp-3 text-sm">{post.content}</p>
              <div className="flex justify-between items-center text-sm text-gray-400 border-t border-gray-800 pt-4">
                <span className="flex items-center gap-1 text-green-400 font-bold"><ThumbsUp size={14} /> {post.likes}</span>
                <span className="flex items-center gap-1 text-purple-400"><Eye size={14} /> {post.views}</span>
                <span className="text-xs">{new Date(post.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}