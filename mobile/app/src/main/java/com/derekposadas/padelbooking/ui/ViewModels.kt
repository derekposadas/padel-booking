package com.derekposadas.padelbooking.ui

import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.CreationExtras
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.derekposadas.padelbooking.AppContainer
import com.derekposadas.padelbooking.PadelApp
import com.derekposadas.padelbooking.ui.auth.AuthViewModel
import com.derekposadas.padelbooking.ui.book.BookViewModel
import com.derekposadas.padelbooking.ui.bookings.MyBookingsViewModel
import com.derekposadas.padelbooking.ui.shop.ShopViewModel

private fun CreationExtras.container(): AppContainer =
    (this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY] as PadelApp).container

/** Crea los ViewModels con sus dependencias sacadas del [AppContainer]. */
val PadelViewModelFactory: ViewModelProvider.Factory = viewModelFactory {
    initializer { AuthViewModel(container().authRepository) }
    initializer { BookViewModel(container().bookingRepository) }
    initializer { MyBookingsViewModel(container().bookingRepository) }
    initializer { ShopViewModel(container().shopRepository) }
}
