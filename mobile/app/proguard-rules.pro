# Los modelos de la API se serializan con kotlinx.serialization (genera su propio código, sin reflexión)
-keepattributes *Annotation*, InnerClasses, Signature, Exceptions
-keep,allowobfuscation,allowshrinking interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class kotlin.coroutines.Continuation
