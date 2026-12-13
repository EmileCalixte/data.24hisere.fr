FROM phpmyadmin:5.2.3-apache

RUN apt-get update && apt-get install -y --no-install-recommends apache2-utils \
    && rm -rf /var/lib/apt/lists/*

COPY basic-auth.conf /etc/apache2/conf-available/basic-auth.conf
RUN a2enconf basic-auth

COPY php-overrides.ini /usr/local/etc/php/conf.d/zz-pma-overrides.ini

COPY entrypoint.sh /usr/local/bin/docker-entrypoint-pma.sh
RUN chmod +x /usr/local/bin/docker-entrypoint-pma.sh

ENTRYPOINT ["docker-entrypoint-pma.sh"]
CMD ["apache2-foreground"]
