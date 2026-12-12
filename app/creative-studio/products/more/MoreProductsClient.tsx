"use client";
import {useEffect,useMemo,useState} from "react";

export type PublicStyle={
  blueprintId:number;title:string;category:string;brand:string;image:string;
};
type Sort="category"|"a-z"|"z-a";
type PageSize=12|24|48|60|72|"all";
const compare=new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});
const pageSizes:ReadonlyArray<PageSize>=[12,24,48,60,72,"all"];
function prettyName(s:string){
  return s.replace(/\bApron\s*\(AOP\)/gi,"Apron")
    .replace(/\s*·\s*Printify catalog example$/i,"").trim();
}
export default function MoreProductsClient({items}:{items:PublicStyle[]}){
  const [category,setCategory]=useState("All");
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState<Sort>("category");
  const [perPage,setPerPage]=useState<PageSize>(12);
  const [page,setPage]=useState(1);
  const [selected,setSelected]=useState<PublicStyle|null>(null);
  const categories=useMemo(()=>[...new Set(items.map(p=>p.category))].sort(compare.compare),[items]);
  const matching=useMemo(()=>{
    const term=query.toLocaleLowerCase().trim();
    return items.filter(p=>(category==="All"||p.category===category)&&(
      !term||[p.title,p.brand,p.category].some(text=>text.toLocaleLowerCase().includes(term))
    )).sort((a,b)=>{
      const name=compare.compare(prettyName(a.title),prettyName(b.title));
      if(sort==="a-z")return name;
      if(sort==="z-a")return -name;
      return compare.compare(a.category,b.category)||name;
    });
  },[items,category,query,sort]);
  const totalPages=Math.max(1,Math.ceil(matching.length/(perPage==="all"?Math.max(1,matching.length):perPage)));
  const currentPage=Math.min(page,totalPages);
  const from=perPage==="all"?0:(currentPage-1)*perPage;
  const to=perPage==="all"?matching.length:Math.min(matching.length,from+perPage);
  const visible=matching.slice(from,to);

  useEffect(()=>{
    if(!selected)return;
    function keydown(e:KeyboardEvent){if(e.key==="Escape")setSelected(null);}
    window.addEventListener("keydown",keydown);
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return()=>{
      window.removeEventListener("keydown",keydown);
      document.body.style.overflow=previous;
    };
  },[selected]);
  function showCategory(v:string){setCategory(v);setPage(1);}
  function nextPage(v:number){
    setPage(Math.max(1,Math.min(totalPages,v)));
    document.getElementById("novea-more-results")?.scrollIntoView({
      behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",
      block:"start"
    });
  }
  return <section className="novea-more-collection" aria-label="Additional product styles" data-styles={items.length} data-checkout-enabled="false">
    <div className="novea-more-heading">
      <h2>Explore {items.length} product styles</h2>
      <p>Browse our expanded collection of product possibilities. Photos show genuine supplier examples, not finished personalizations.</p>
    </div>
    <div className="novea-more-controls">
      <label>Find a product
        <input type="search" value={query} placeholder="Search products"
          onChange={e=>{setQuery(e.target.value);setPage(1);}}
          aria-label="Find a product by name or category"/>
      </label>
      <label>Category
        <select value={category} onChange={e=>showCategory(e.target.value)} aria-label="Filter new product styles by category">
          <option value="All">All categories ({items.length})</option>
          {categories.map(c=><option value={c} key={c}>{c} ({items.filter(p=>p.category===c).length})</option>)}
        </select>
      </label>
      <label>Sort by
        <select value={sort} onChange={e=>{setSort(e.target.value as Sort);setPage(1);}} aria-label="Sort new product styles">
          <option value="category">Category · A to Z</option>
          <option value="a-z">Name: A to Z</option>
          <option value="z-a">Name: Z to A</option>
        </select>
      </label>
      <label>Items per page
        <select value={perPage} onChange={e=>{const v=e.target.value;setPerPage(v==="all"?"all":Number(v) as PageSize);setPage(1);}}>
          {pageSizes.map(n=><option value={n} key={n}>{n==="all"?"All styles":n+" styles"}</option>)}
        </select>
      </label>
    </div>
    <div className="novea-more-results-heading" id="novea-more-results">
      <p role="status" aria-live="polite">
        {matching.length?("Showing "+(from+1)+"–"+to+" of "+matching.length+" styles"):"No matching styles"}
      </p>
      {category!=="All"&&<button onClick={()=>showCategory("All")} type="button">All categories</button>}
    </div>
    <div className="novea-more-grid">
      {visible.map(p=><article className="novea-more-card" key={p.blueprintId}>
        <button type="button" className="novea-more-photo" onClick={()=>setSelected(p)}
          aria-label={"View "+prettyName(p.title)+" and supplier photo"}>
          <img src={p.image} alt={prettyName(p.title)+" — supplier example"} loading="lazy" />
        </button>
        <div className="novea-more-card-body">
          <span className="novea-more-category">{p.category}</span>
          <h3>{prettyName(p.title)}</h3>
          <button className="novea-more-view" type="button" onClick={()=>setSelected(p)}>
            View Product
          </button>
        </div>
      </article>)}
    </div>
    {!matching.length&&<p className="novea-more-empty">Try another search or category.</p>}
    {totalPages>1&&<nav className="novea-more-pages" aria-label="Browse collection pages">
      <button type="button" disabled={currentPage===1} onClick={()=>nextPage(currentPage-1)}>Previous</button>
      <span>Page {currentPage} of {totalPages}</span>
      <button type="button" disabled={currentPage===totalPages} onClick={()=>nextPage(currentPage+1)}>Next</button>
    </nav>}
    {selected&&<div className="novea-more-modal-backdrop"
      onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}>
      <section className="novea-more-modal" role="dialog" aria-modal="true" aria-label={"View "+prettyName(selected.title)}>
        <div className="novea-more-modal-top">
          <h2>{prettyName(selected.title)}</h2>
          <button type="button" onClick={()=>setSelected(null)} autoFocus aria-label="Close product details">✕ Close</button>
        </div>
        <div className="novea-more-modal-body">
          <img src={selected.image} alt={prettyName(selected.title)+" — full supplier product example"}/>
          <div>
            <p className="novea-more-category">{selected.category}</p>
            {selected.brand&&selected.brand!=="Generic brand"&&<p><strong>Brand:</strong> {selected.brand}</p>}
            <p>This product style can be personalized when its available print options and shipping-included price are confirmed.</p>
            <p className="novea-more-modal-note">This is an authentic supplier product photo. Ordering and product-specific customization are not enabled for this style yet.</p>
          </div>
        </div>
      </section>
    </div>}
  </section>;
}