package com.allo.hermes

import android.annotation.SuppressLint
import android.os.Bundle
import android.text.InputType
import android.webkit.CookieManager
import android.webkit.HttpAuthHandler
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private val hermesUrl = "https://contactcenter360.icosnet.com/hermes360/Supervision/Login.aspx?Id_Admin=1&Culture_inf=fr-FR&Oid_Company=h8DfFqsK&Oid_Network=&Oid_Network_Agent=&Station=&Phone=&COLOR=LIGHT&Tz=W.%20Central%20Africa%20Standard%20Time"
    private lateinit var web: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        web = findViewById(R.id.webview)

        // Les cookies de session sont conservés : on se connecte une seule fois.
        CookieManager.getInstance().setAcceptCookie(true)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        // Certains serveurs refusent l'identifiant WebView (mention « wv ») : on présente un navigateur Chrome classique.
        web.settings.userAgentString = web.settings.userAgentString
            .replace("; wv", "")
            .replace("Version/4.0 ", "")

        web.webViewClient = object : WebViewClient() {

            // Le serveur demande un identifiant (authentification HTTP / Windows).
            // On affiche un formulaire ; la WebView garde ensuite l'identifiant.
            override fun onReceivedHttpAuthRequest(
                view: WebView,
                handler: HttpAuthHandler,
                host: String?,
                realm: String?
            ) {
                val layout = LinearLayout(this@MainActivity).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(48, 16, 48, 0)
                }
                val user = EditText(this@MainActivity).apply { hint = "Identifiant" }
                val pass = EditText(this@MainActivity).apply {
                    hint = "Mot de passe"
                    inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
                }
                layout.addView(user)
                layout.addView(pass)

                AlertDialog.Builder(this@MainActivity)
                    .setTitle("Connexion au serveur Hermès")
                    .setMessage(realm ?: host ?: "")
                    .setView(layout)
                    .setCancelable(false)
                    .setPositiveButton("Valider") { _, _ ->
                        handler.proceed(user.text.toString(), pass.text.toString())
                    }
                    .setNegativeButton("Annuler") { _, _ -> handler.cancel() }
                    .show()
            }

            override fun onPageFinished(view: WebView, url: String?) {
                // Injecte le tableau de bord par-dessus la page Hermes360.
                val js = assets.open("hermes_overlay.js").bufferedReader().use { it.readText() }
                view.evaluateJavascript(js, null)
            }
        }

        web.loadUrl(hermesUrl)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }
}
