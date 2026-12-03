package com.derekposadas.padelbooking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class PadelBookingApplication {

    public static void main(String[] args) {
        SpringApplication.run(PadelBookingApplication.class, args);
    }
}
