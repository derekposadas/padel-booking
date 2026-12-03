package com.derekposadas.padelbooking

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.derekposadas.padelbooking.ui.PadelAppUi
import com.derekposadas.padelbooking.ui.theme.PadelTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val container = (application as PadelApp).container
        setContent {
            PadelTheme {
                PadelAppUi(container.sessionStore, container.authRepository)
            }
        }
    }
}
