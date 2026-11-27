'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

interface Produit {
  id: number;
  nom: string;
  categorie: string;
  prix: number;
  unite: string;
  stock: number;
}

export default function ClientPage() {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [chargement, setChargement] = useState(true);
  const [filtreActif, setFiltreActif] = useState('Tous');
  const [panier, setPanier] = useState(0);

  // Récupération des produits depuis la base de données Supabase
  useEffect(() => {
    fetch('/api/produits')
      .then((res) => res.json())
      .then((data) => {
        setProduits(data);
        setChargement(false);
      })
      .catch((err) => {
        console.error("Erreur de chargement", err);
        setChargement(false);
      });
  }, []);

  // Fonction pour passer une commande
  const handleCommander = async (produit: Produit) => {
    try {
      const res = await fetch('/api/commandes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientNom: "Client Boutique",
          produitNom: produit.nom,
          quantite: 1,
          montant: produit.prix,
        }),
      });

      if (res.ok) {
        setPanier(panier + 1);
        alert(`✅ Commande réussie pour : ${produit.nom} !\nMontant : ${produit.prix} FCFA`);
      } else {
        alert("❌ Erreur lors de la commande.");
      }
    } catch (error) {
      alert("❌ Erreur réseau.");
    }
  };

  // Liste des catégories pour les filtres
  const categories = ['Tous', 'Chair', 'Poussin', 'Reproducteur', 'Œuf', 'Mil', 'Service'];

  // Filtrage des produits
  const produitsAffiches = filtreActif === 'Tous' 
    ? produits 
    : produits.filter(p => p.categorie === filtreActif);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-4 md:p-8 font-sans">
      
      {/* Barre de navigation */}
      <nav className="flex justify-between items-center mb-12 border-b border-[#D4AF37]/30 pb-4 max-w-6xl mx-auto">
        <Link href="/" className="text-2xl font-serif text-[#D4AF37] hover:text-[#E63946] transition">
          FE-DIA Corp.
        </Link>
        <div className="flex gap-6 items-center">
          <span className="cursor-pointer hover:text-[#D4AF37] transition font-medium">
            Panier ({panier})
          </span>
          <Link href="/" className="cursor-pointer text-gray-400 hover:text-[#E63946] transition">
            Déconnexion
          </Link>
        </div>
      </nav>

      {/* En-tête de la boutique */}
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-serif mb-2 text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-white">
          Notre Catalogue
        </h1>
        <p className="text-gray-400 mb-8 text-lg">
          Découvrez nos races premium, poussins et services, livrés à Bamako.
        </p>

        {/* Filtres interactifs */}
        <div className="flex flex-wrap gap-3 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFiltreActif(cat)}
              className={`px-5 py-2 rounded-full font-medium transition-all duration-300 ${
                filtreActif === cat
                  ? 'bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.4)]'
                  : 'border border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#D4AF37]/10'
              }`}
            >
              {cat === 'Œuf' ? 'Œufs' : cat === 'Poussin' ? 'Poussins' : cat === 'Reproducteur' ? 'Reproducteurs' : cat === 'Service' ? 'Services' : cat}
            </button>
          ))}
        </div>

        {/* Grille de produits */}
        {chargement ? (
          <div className="flex justify-center items-center h-64">
            <p className="text-[#D4AF37] animate-pulse text-xl">Chargement du catalogue...</p>
          </div>
        ) : produitsAffiches.length === 0 ? (
          <div className="text-center text-gray-500 py-20 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-xl">Aucun produit disponible dans cette catégorie pour le moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {produitsAffiches.map((produit) => (
              <div 
                key={produit.id} 
                className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 hover:border-[#D4AF37]/60 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(212,175,55,0.1)]"
              >
                {/* Image placeholder */}
                <div className="h-40 bg-[#151515] rounded-xl mb-4 flex items-center justify-center text-gray-600 border border-white/5 group-hover:border-[#D4AF37]/30 transition-colors">
                  <span className="text-sm">[Image {produit.categorie}]</span>
                </div>
                
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-xl font-bold text-white leading-tight">{produit.nom}</h2>
                  <span className="text-xs bg-white/10 px-2 py-1 rounded text-gray-300">{produit.stock} en stock</span>
                </div>
                
                <p className="text-sm text-gray-400 mb-6">{produit.unite}</p>
                
                <div className="flex justify-between items-center border-t border-white/10 pt-4">
                  <span className="text-[#D4AF37] font-bold text-2xl">
                    {produit.prix.toLocaleString('fr-FR')} FCFA
                  </span>
                  <button 
                    onClick={() => handleCommander(produit)}
                    disabled={produit.stock === 0}
                    className={`px-5 py-2.5 rounded-lg font-semibold transition-all ${
                      produit.stock === 0 
                        ? 'bg-gray-600 cursor-not-allowed text-gray-400'
                        : 'bg-[#E63946] hover:bg-red-700 text-white shadow-lg shadow-red-900/20'
                    }`}
                  >
                    {produit.stock === 0 ? 'Épuisé' : 'Commander'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
