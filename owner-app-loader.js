(function(){
  var parts = ["owner-app-p1.js?v=115","owner-app-p2.js?v=115","owner-app-p3.js?v=115"];
  var code = [];
  var i = 0;
  function next(){
    if(i >= parts.length){
      var s = document.createElement("script");
      s.textContent = code.join("");
      document.body.appendChild(s);
      return;
    }
    fetch(parts[i++], {cache:"no-store"}).then(function(r){ return r.text(); }).then(function(t){
      code.push(t); next();
    }).catch(function(e){ console.error("owner-app load fail", e); });
  }
  next();
})();
