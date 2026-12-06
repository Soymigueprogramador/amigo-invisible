import { Gift, Users, CheckCircle } from 'lucide-react'

function App() {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <section className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <Gift size={32} className="text-purple-600" />
        </div>

        <h1 className="text-3xl font-bold text-slate-800 mb-3">
          Amigo Invisible 🎁
        </h1>

        <p className="text-slate-500 mb-6">
          ¡La configuración inicial está funcionando!
        </p>

        <div className="space-y-3 text-left">
          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg">
            <CheckCircle className="text-green-500" size={22} />
            <span className="text-slate-700">Tailwind CSS funcionando</span>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg">
            <Users className="text-purple-500" size={22} />
            <span className="text-slate-700">Lucide React funcionando</span>
          </div>
        </div>

        <button className="w-full mt-7 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition-colors">
          Configuración completada
        </button>
      </section>
    </main>
  )
}

export default App